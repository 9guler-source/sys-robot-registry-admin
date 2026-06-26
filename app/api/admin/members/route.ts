import { NextRequest, NextResponse } from 'next/server'
import { adminClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') ?? ''
  const filter = searchParams.get('filter') ?? 'all'
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const limit = 20
  const offset = (page - 1) * limit

  // status 컬럼 포함 조회 시도
  let query = adminClient
    .from('members')
    .select('id, nickname, email, member_type, status, suspended_until, suspended_reason, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (search) {
    query = query.or(`nickname.ilike.%${search}%,email.ilike.%${search}%`)
  }
  if (filter === 'regular') query = query.eq('member_type', 'regular')
  else if (filter === 'associate') query = query.eq('member_type', 'associate')
  else if (filter === 'suspended') query = query.eq('status', 'suspended')
  else if (filter === 'deleted') query = query.eq('status', 'deleted')

  const { data, count, error } = await query

  if (error) {
    console.error('[admin] members GET error:', JSON.stringify(error))

    // status 컬럼이 없는 경우 → 기본 컬럼만으로 재시도
    if (error.code === '42703') {
      console.warn('[admin] status column missing — retrying without admin columns')
      const { data: fallback, count: fallbackCount, error: fallbackErr } = await adminClient
        .from('members')
        .select('id, nickname, email, member_type, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (fallbackErr) {
        return NextResponse.json({ error: fallbackErr.message, _hint: 'admin-schema.sql 실행 필요' }, { status: 500 })
      }

      const normalized = (fallback ?? []).map((m) => ({
        ...m,
        status: 'active',
        suspended_until: null,
        suspended_reason: null,
      }))
      return NextResponse.json({
        data: normalized,
        total: fallbackCount ?? 0,
        page,
        limit,
        _warning: 'admin-schema.sql 미실행 — 정지/삭제 기능 불가',
      })
    }

    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data, total: count ?? 0, page, limit })
}
