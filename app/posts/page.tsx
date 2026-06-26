'use client'
import { useEffect, useState, useCallback } from 'react'
import AdminLayout from '@/components/AdminLayout'
import ConfirmModal from '@/components/ConfirmModal'

const BOARDS = ['', 'free', 'notice', 'qna', 'review', 'event', 'market']

interface Post {
  id: string
  title: string
  author_nickname: string
  board_slug: string
  created_at: string
}

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [board, setBoard] = useState('')
  const [loading, setLoading] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  function showToast(msg: string, ok: boolean) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/posts?page=${page}&board=${encodeURIComponent(board)}`)
      const json = await res.json()
      setPosts(json.data ?? [])
      setTotal(json.total ?? 0)
    } catch {
      showToast('목록 로딩 실패', false)
    } finally {
      setLoading(false)
    }
  }, [page, board])

  useEffect(() => { load() }, [load])

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/admin/posts/${deleteTarget.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) {
        showToast(`삭제 실패: ${json.error ?? res.status}`, false)
      } else {
        showToast('게시글이 삭제되었습니다.', true)
        load()
      }
    } catch {
      showToast('삭제 중 오류가 발생했습니다.', false)
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 20))

  return (
    <AdminLayout>
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm text-white transition-all ${
            toast.ok ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        게시글 관리{' '}
        <span className="text-base font-normal text-gray-500">({total}개)</span>
      </h2>

      {/* 게시판 필터 */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {BOARDS.map((b) => (
          <button
            key={b}
            onClick={() => { setBoard(b); setPage(1) }}
            className={`px-3 py-2 text-sm rounded-lg transition-colors ${
              board === b
                ? 'bg-[#1E3A5F] text-white'
                : 'bg-white border text-gray-600 hover:bg-gray-50'
            }`}
          >
            {b === '' ? '전체' : b}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 text-gray-600">제목</th>
              <th className="text-left px-4 py-3 text-gray-600">작성자</th>
              <th className="text-left px-4 py-3 text-gray-600">게시판</th>
              <th className="text-left px-4 py-3 text-gray-600">작성일</th>
              <th className="px-4 py-3 w-16"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  로딩 중...
                </td>
              </tr>
            ) : posts.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  게시글이 없습니다.
                </td>
              </tr>
            ) : (
              posts.map((p) => (
                <tr key={p.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 max-w-[240px] truncate font-medium">{p.title}</td>
                  <td className="px-4 py-3 text-gray-600">{p.author_nickname}</td>
                  <td className="px-4 py-3 text-gray-600">{p.board_slug}</td>
                  <td className="px-4 py-3 text-gray-400">
                    {new Date(p.created_at).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setDeleteTarget(p)}
                      className="text-red-500 hover:text-red-700 text-xs font-medium"
                    >
                      삭제
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-4">
          {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`px-3 py-1.5 text-sm rounded transition-colors ${
                page === p
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-white border text-gray-600 hover:bg-gray-50'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="게시글 삭제"
          message={`"${deleteTarget.title}" 게시글을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
          confirmLabel={deleting ? '삭제 중...' : '삭제'}
          danger
        />
      )}
    </AdminLayout>
  )
}
