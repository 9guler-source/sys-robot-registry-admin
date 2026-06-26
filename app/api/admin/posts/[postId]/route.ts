import { NextRequest, NextResponse } from 'next/server'
import { adminClient } from '@/lib/supabase'

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params

  // FK 제약: comments → likes → posts 순으로 삭제
  const { error: commentErr } = await adminClient.from('comments').delete().eq('post_id', postId)
  if (commentErr) console.warn('[admin] comments delete warn:', commentErr.message)

  const { error: likeErr } = await adminClient.from('likes').delete().eq('post_id', postId)
  if (likeErr) console.warn('[admin] likes delete warn:', likeErr.message)

  const { error } = await adminClient.from('posts').delete().eq('id', postId)
  if (error) {
    console.error('[admin] post delete error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  try {
    await adminClient.from('admin_logs').insert({
      action: 'delete',
      target_type: 'post',
      target_id: postId,
      detail: '관리자 삭제',
    })
  } catch (logErr) {
    console.warn('[admin] admin_logs insert failed (non-fatal):', logErr)
  }

  return NextResponse.json({ ok: true })
}
