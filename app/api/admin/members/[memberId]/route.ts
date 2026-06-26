import { NextRequest, NextResponse } from 'next/server'
import { adminClient } from '@/lib/supabase'

async function writeLog(action: string, targetId: string, detail: string) {
  const { error } = await adminClient.from('admin_logs').insert({
    action,
    target_type: 'member',
    target_id: targetId,
    detail,
  })
  if (error) console.warn('[admin] admin_logs insert failed (non-fatal):', error.message)
}

export async function GET(
  _: NextRequest,
  { params }: { params: Promise<{ memberId: string }> },
) {
  const { memberId } = await params
  console.log('[admin] GET member:', memberId)

  const { data: member, error: memberErr } = await adminClient
    .from('members')
    .select('*')
    .eq('id', memberId)
    .single()

  if (memberErr) {
    console.error('[admin] member GET error:', JSON.stringify(memberErr))
    return NextResponse.json({ error: memberErr.message }, { status: 404 })
  }

  // posts 조회: board_id → board_code 변환
  const { data: rawPosts, error: postsErr } = await adminClient
    .from('posts')
    .select('id, title, board_id, created_at')
    .eq('author_id', memberId)
    .order('created_at', { ascending: false })
    .limit(20)

  if (postsErr) {
    console.warn('[admin] posts fetch warn:', postsErr.message)
  }

  const postList = rawPosts ?? []
  const boardIds = Array.from(new Set(postList.map((p) => p.board_id).filter(Boolean)))
  const boardMap: Record<string, string> = {}
  if (boardIds.length > 0) {
    const { data: boards } = await adminClient
      .from('boards')
      .select('id, board_code')
      .in('id', boardIds)
    for (const b of boards ?? []) boardMap[b.id] = b.board_code
  }

  const posts = postList.map((p) => ({
    id: p.id,
    title: p.title,
    board_slug: boardMap[p.board_id] ?? '-',
    created_at: p.created_at,
  }))

  return NextResponse.json({ member, posts })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ memberId: string }> },
) {
  const { memberId } = await params
  const body = await req.json()
  const { action, days, reason } = body
  console.log('[admin] PATCH member:', memberId, 'action:', action)

  if (action === 'suspend') {
    const suspendedUntil =
      days === -1 ? null : new Date(Date.now() + days * 86_400_000).toISOString()

    const { error, data } = await adminClient
      .from('members')
      .update({
        status: 'suspended',
        suspended_until: suspendedUntil,
        suspended_reason: reason ?? null,
      })
      .eq('id', memberId)
      .select('id, status')

    console.log('[admin] suspend result:', JSON.stringify({ error, data }))

    if (error) {
      console.error('[admin] member suspend error:', JSON.stringify(error))
      return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
    }

    const daysLabel = days === -1 ? '영구' : `${days}일`
    await writeLog('suspend', memberId, `${daysLabel} 정지: ${reason ?? ''}`)
    return NextResponse.json({ ok: true })
  }

  if (action === 'restore') {
    const { error, data } = await adminClient
      .from('members')
      .update({ status: 'active', suspended_until: null, suspended_reason: null })
      .eq('id', memberId)
      .select('id, status')

    console.log('[admin] restore result:', JSON.stringify({ error, data }))

    if (error) {
      console.error('[admin] member restore error:', JSON.stringify(error))
      return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
    }

    await writeLog('restore', memberId, '정지 해제')
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'invalid action' }, { status: 400 })
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ memberId: string }> },
) {
  const { memberId } = await params
  console.log('[admin] DELETE member:', memberId)

  const { error, data } = await adminClient
    .from('members')
    .update({ status: 'deleted' })
    .eq('id', memberId)
    .select('id, status')

  console.log('[admin] delete result:', JSON.stringify({ error, data }))

  if (error) {
    console.error('[admin] member delete error:', JSON.stringify(error))
    return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
  }

  await writeLog('delete', memberId, '관리자 삭제')
  return NextResponse.json({ ok: true })
}
