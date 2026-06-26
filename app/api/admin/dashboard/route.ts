import { NextResponse } from 'next/server'
import { adminClient } from '@/lib/supabase'

export async function GET() {
  const today = new Date().toISOString().split('T')[0]

  const [
    { count: totalMembers },
    { count: regularMembers },
    { count: associateMembers },
    { count: totalPosts },
    { count: todayPosts },
    { data: recentMembers },
  ] = await Promise.all([
    adminClient.from('members').select('*', { count: 'exact', head: true }),
    adminClient.from('members').select('*', { count: 'exact', head: true }).eq('member_type', 'regular'),
    adminClient.from('members').select('*', { count: 'exact', head: true }).eq('member_type', 'associate'),
    adminClient.from('posts').select('*', { count: 'exact', head: true }),
    adminClient.from('posts').select('*', { count: 'exact', head: true }).gte('created_at', today),
    adminClient.from('members').select('id, nickname, email, member_type, created_at').order('created_at', { ascending: false }).limit(5),
  ])

  // status 컬럼이 있을 때만 정지 회원 수 조회
  let suspendedMembers: number | null = null
  const { count: sc, error: scErr } = await adminClient
    .from('members')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'suspended')
  if (!scErr) suspendedMembers = sc

  // posts: author_id → nickname join
  const { data: rawPosts } = await adminClient
    .from('posts')
    .select('id, title, author_id, created_at')
    .order('created_at', { ascending: false })
    .limit(5)

  const authorIds = Array.from(new Set((rawPosts ?? []).map((p) => p.author_id).filter(Boolean)))
  const memberMap: Record<string, string> = {}
  if (authorIds.length > 0) {
    const { data: authors } = await adminClient.from('members').select('id, nickname').in('id', authorIds)
    for (const a of authors ?? []) memberMap[a.id] = a.nickname
  }

  const recentPosts = (rawPosts ?? []).map((p) => ({
    id: p.id,
    title: p.title,
    author_nickname: memberMap[p.author_id] ?? '-',
    created_at: p.created_at,
  }))

  return NextResponse.json({
    totalMembers,
    regularMembers,
    associateMembers,
    suspendedMembers,
    totalPosts,
    todayPosts,
    recentMembers,
    recentPosts,
  })
}
