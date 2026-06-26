'use client'
import { useEffect, useState, useCallback } from 'react'
import AdminLayout from '@/components/AdminLayout'
import ConfirmModal from '@/components/ConfirmModal'

interface Board {
  id: string
  board_name: string
  board_code: string
  is_write_disabled: boolean
  disabled_reason: string | null
}

export default function BoardsPage() {
  const [boards, setBoards] = useState<Board[]>([])
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState<null | { board: Board; action: 'disable' | 'enable' }>(null)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  function showToast(msg: string, ok: boolean) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/boards')
      const json = await res.json()
      if (!res.ok) {
        showToast(`목록 로딩 실패: ${json.error ?? res.status}`, false)
      } else {
        setBoards(json.data ?? [])
      }
    } catch {
      showToast('목록 로딩 중 오류 발생', false)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function handleToggle() {
    if (!modal) return
    setSaving(true)
    try {
      const res = await fetch('/api/admin/boards', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boardId: modal.board.id,
          action: modal.action,
          reason: reason || undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        showToast(`처리 실패: ${json.error ?? res.status}`, false)
      } else {
        showToast(
          modal.action === 'disable'
            ? `${modal.board.board_name} 게시판 쓰기를 정지했습니다.`
            : `${modal.board.board_name} 게시판 쓰기를 허용했습니다.`,
          true,
        )
        setModal(null)
        setReason('')
        load()
      }
    } catch {
      showToast('처리 중 오류가 발생했습니다.', false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout>
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-sm text-white ${
            toast.ok ? 'bg-green-600' : 'bg-red-600'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <h2 className="text-2xl font-bold text-gray-900 mb-6">게시판 관리</h2>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 text-gray-600">게시판 이름</th>
              <th className="text-left px-4 py-3 text-gray-600">슬러그</th>
              <th className="text-left px-4 py-3 text-gray-600">쓰기 상태</th>
              <th className="text-left px-4 py-3 text-gray-600">정지 사유</th>
              <th className="px-4 py-3 w-28"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  로딩 중...
                </td>
              </tr>
            ) : boards.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  게시판이 없습니다.
                </td>
              </tr>
            ) : (
              boards.map((b) => (
                <tr key={b.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{b.board_name}</td>
                  <td className="px-4 py-3 text-gray-600">{b.board_code}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium ${
                        b.is_write_disabled
                          ? 'bg-red-100 text-red-700'
                          : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {b.is_write_disabled ? '쓰기 정지' : '정상'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {b.disabled_reason ?? '-'}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => {
                        setModal({
                          board: b,
                          action: b.is_write_disabled ? 'enable' : 'disable',
                        })
                        setReason('')
                      }}
                      className={`px-3 py-1.5 text-xs rounded-lg transition-colors font-medium ${
                        b.is_write_disabled
                          ? 'bg-green-600 hover:bg-green-700 text-white'
                          : 'bg-red-600 hover:bg-red-700 text-white'
                      }`}
                    >
                      {b.is_write_disabled ? '쓰기 허용' : '쓰기 정지'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 쓰기 정지 모달 */}
      {modal && modal.action === 'disable' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-bold mb-1">게시판 쓰기 정지</h3>
            <p className="text-sm text-gray-500 mb-4">
              <span className="font-medium text-gray-800">{modal.board.board_name}</span> 게시판의 쓰기를 정지합니다.
            </p>
            <label className="block text-sm text-gray-600 mb-1">정지 사유</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="정지 사유를 입력하세요 (선택)"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] mb-4 resize-none"
            />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setModal(null)}
                disabled={saving}
                className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                취소
              </button>
              <button
                onClick={handleToggle}
                disabled={saving}
                className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50"
              >
                {saving ? '처리 중...' : '정지 적용'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 쓰기 허용 모달 */}
      {modal && modal.action === 'enable' && (
        <ConfirmModal
          title="쓰기 허용"
          message={`${modal.board.board_name} 게시판의 쓰기 정지를 해제하시겠습니까?`}
          onConfirm={handleToggle}
          onCancel={() => setModal(null)}
          confirmLabel={saving ? '처리 중...' : '허용'}
        />
      )}
    </AdminLayout>
  )
}
