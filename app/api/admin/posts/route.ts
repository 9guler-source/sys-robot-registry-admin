import { NextRequest, NextResponse } from 'next/server'
import { adminClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const boardCode = searchParams.get('board') ?? ''
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const limit = 20
  const offset = (page - 1) * limit

  // board_code 필터가 있을 때 board_id로 변환
  let boardId: string | null = null
  if (boardCode) {
    const { data: board } = await adminClient
      .from('boards')
      .select('id')
      .eq('board_code', boardCode)
      .single()
    boardId = board?.id ?? null
    if (!boardId) {
      return NextResponse.json({ data: [], total: 0, page, limit })
    }
  }

  let query = adminClient
    .from('posts')
    .select('id, board_id, author_id, title, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (boardId) query = query.eq('board_id', boardId)

  const { data: posts, count, error } = await query
  if (error) {
    console.error('[admin] posts GET error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const postList = posts ?? []

  // 작성자 닉네임 일괄 조회
  const authorIds = Array.from(new Set(postList.map((p) => p.author_id).filter(Boolean)))
  const memberMap: Record<string, string> = {}
  if (authorIds.length > 0) {
    const { data: members } = await adminClient
      .from('members')
      .select('id, nickname')
      .in('id', authorIds)
    for (const m of members ?? []) memberMap[m.id] = m.nickname
  }

  // 게시판 board_code 일괄 조회
  const boardIds = Array.from(new Set(postList.map((p) => p.board_id).filter(Boolean)))
  const boardMap: Record<string, string> = {}
  if (boardIds.length > 0) {
    const { data: boards } = await adminClient
      .from('boards')
      .select('id, board_code')
      .in('id', boardIds)
    for (const b of boards ?? []) boardMap[b.id] = b.board_code
  }

  const enriched = postList.map((p) => ({
    id: p.id,
    title: p.title,
    author_nickname: memberMap[p.author_id] ?? '-',
    board_slug: boardMap[p.board_id] ?? '-',
    created_at: p.created_at,
  }))

  return NextResponse.json({ data: enriched, total: count ?? 0, page, limit })
}
