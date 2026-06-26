import { NextRequest, NextResponse } from 'next/server'
import { adminClient } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await adminClient
    .from('boards')
    .select('id, board_name, board_code, is_write_disabled, disabled_reason')
    .order('id', { ascending: true })
  if (error) {
    console.error('[admin] boards GET error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ data })
}

export async function PATCH(req: NextRequest) {
  const body = await req.json()
  const { boardId, action, reason } = body

  if (!boardId || !action) {
    return NextResponse.json({ error: 'boardId and action are required' }, { status: 400 })
  }

  if (action === 'disable') {
    const { error } = await adminClient
      .from('boards')
      .update({ is_write_disabled: true, disabled_reason: reason ?? null })
      .eq('id', boardId)
    if (error) {
      console.error('[admin] boards disable error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    try {
      await adminClient.from('admin_logs').insert({
        action: 'disable',
        target_type: 'board',
        target_id: String(boardId),
        detail: reason ?? '쓰기 정지',
      })
    } catch (logErr) {
      console.warn('[admin] admin_logs insert failed (non-fatal):', logErr)
    }
    return NextResponse.json({ ok: true })
  }

  if (action === 'enable') {
    const { error } = await adminClient
      .from('boards')
      .update({ is_write_disabled: false, disabled_reason: null })
      .eq('id', boardId)
    if (error) {
      console.error('[admin] boards enable error:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }
    try {
      await adminClient.from('admin_logs').insert({
        action: 'enable',
        target_type: 'board',
        target_id: String(boardId),
        detail: '쓰기 허용',
      })
    } catch (logErr) {
      console.warn('[admin] admin_logs insert failed (non-fatal):', logErr)
    }
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'invalid action' }, { status: 400 })
}
