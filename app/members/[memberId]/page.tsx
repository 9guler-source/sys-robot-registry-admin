'use client'
import { useEffect, useState, useCallback, use } from 'react'
import { useRouter } from 'next/navigation'
import AdminLayout from '@/components/AdminLayout'
import ConfirmModal from '@/components/ConfirmModal'

interface Member {
  id: string
  nickname: string
  email: string
  member_type: string
  status: string
  created_at: string
  suspended_until: string | null
  suspended_reason: string | null
}
interface Post {
  id: string
  title: string
  board_slug: string
  created_at: string
}

const SUSPEND_DAYS = [
  { label: '1일', value: 1 },
  { label: '3일', value: 3 },
  { label: '7일', value: 7 },
  { label: '30일', value: 30 },
  { label: '영구', value: -1 },
]

const STATUS_LABEL: Record<string, string> = {
  active: '정상',
  suspended: '정지',
  deleted: '삭제됨',
}
const STATUS_COLOR: Record<string, string> = {
  active: 'text-green-600',
  suspended: 'text-red-600',
  deleted: 'text-gray-400',
}

export default function MemberDetailPage({
  params,
}: {
  params: Promise<{ memberId: string }>
}) {
  const { memberId } = use(params)
  const router = useRouter()

  const [member, setMember] = useState<Member | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [loadError, setLoadError] = useState('')
  const [modal, setModal] = useState<null | 'delete' | 'suspend' | 'restore'>(null)
  const [suspendDays, setSuspendDays] = useState(1)
  const [suspendReason, setSuspendReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null)

  function showToast(msg: string, ok: boolean) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 3000)
  }

  const loadMember = useCallback(async () => {
    setLoadError('')
    try {
      const res = await fetch(`/api/admin/members/${memberId}`)
      const json = await res.json()
      if (!res.ok) {
        setLoadError(json.error ?? '회원 정보를 불러올 수 없습니다.')
      } else {
        setMember(json.member)
        setPosts(json.posts ?? [])
      }
    } catch {
      setLoadError('회원 정보를 불러오는 중 오류가 발생했습니다.')
    }
  }, [memberId])

  useEffect(() => { loadMember() }, [loadMember])

  async function handleDelete() {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/members/${memberId}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) {
        showToast(`삭제 실패: ${json.error ?? res.status}`, false)
        setModal(null)
      } else {
        router.push('/members')
      }
    } catch {
      showToast('삭제 중 오류가 발생했습니다.', false)
      setModal(null)
    } finally {
      setSaving(false)
    }
  }

  async function handleSuspend() {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'suspend',
          days: suspendDays,
          reason: suspendReason || undefined,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        showToast(`정지 실패: ${json.error ?? res.status}`, false)
      } else {
        const label = suspendDays === -1 ? '영구' : `${suspendDays}일`
        showToast(`${label} 정지 처리되었습니다.`, true)
        setModal(null)
        setSuspendReason('')
        loadMember()
      }
    } catch {
      showToast('정지 처리 중 오류가 발생했습니다.', false)
    } finally {
      setSaving(false)
    }
  }

  async function handleRestore() {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/members/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore' }),
      })
      const json = await res.json()
      if (!res.ok) {
        showToast(`해제 실패: ${json.error ?? res.status}`, false)
        setModal(null)
      } else {
        showToast('정지가 해제되었습니다.', true)
        setModal(null)
        loadMember()
      }
    } catch {
      showToast('정지 해제 중 오류가 발생했습니다.', false)
      setModal(null)
    } finally {
      setSaving(false)
    }
  }

  if (loadError) {
    return (
      <AdminLayout>
        <div className="text-red-600 bg-red-50 rounded-xl p-6">{loadError}</div>
      </AdminLayout>
    )
  }

  if (!member) {
    return (
      <AdminLayout>
        <p className="text-gray-400">로딩 중...</p>
      </AdminLayout>
    )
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

      <div className="max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.back()}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← 목록
          </button>
          <h2 className="text-2xl font-bold text-gray-900">회원 상세</h2>
        </div>

        {/* 회원 정보 */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['닉네임', member.nickname],
              ['이메일', member.email],
              ['회원 유형', member.member_type],
              [
                '상태',
                <span key="status" className={`font-semibold ${STATUS_COLOR[member.status] ?? ''}`}>
                  {STATUS_LABEL[member.status] ?? member.status}
                </span>,
              ],
              ['가입일', new Date(member.created_at).toLocaleString('ko-KR')],
              ['정지 사유', member.suspended_reason ?? '-'],
              [
                '정지 해제일',
                member.suspended_until
                  ? new Date(member.suspended_until).toLocaleString('ko-KR')
                  : member.status === 'suspended'
                  ? '영구'
                  : '-',
              ],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <dt className="text-gray-500 mb-0.5 text-xs uppercase tracking-wide">{k}</dt>
                <dd className="font-medium text-gray-900">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="flex gap-3 mt-6 pt-4 border-t">
            {member.status !== 'suspended' && member.status !== 'deleted' && (
              <button
                onClick={() => { setModal('suspend'); setSuspendDays(1); setSuspendReason('') }}
                className="px-4 py-2 text-sm bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors"
              >
                일시 정지
              </button>
            )}
            {member.status === 'suspended' && (
              <button
                onClick={() => setModal('restore')}
                className="px-4 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
              >
                정지 해제
              </button>
            )}
            {member.status !== 'deleted' && (
              <button
                onClick={() => setModal('delete')}
                className="px-4 py-2 text-sm bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                회원 삭제
              </button>
            )}
          </div>
        </div>

        {/* 작성 게시글 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="font-semibold text-gray-800 mb-4">
            작성 게시글 ({posts.length})
          </h3>
          {posts.length === 0 ? (
            <p className="text-sm text-gray-400">작성한 게시글이 없습니다.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b">
                <tr>
                  <th className="text-left py-2 text-gray-500">제목</th>
                  <th className="text-left py-2 text-gray-500">게시판</th>
                  <th className="text-left py-2 text-gray-500">작성일</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((p) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-2 max-w-[200px] truncate">{p.title}</td>
                    <td className="py-2 text-gray-600">{p.board_slug}</td>
                    <td className="py-2 text-gray-400">
                      {new Date(p.created_at).toLocaleDateString('ko-KR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 삭제 확인 */}
      {modal === 'delete' && (
        <ConfirmModal
          title="회원 삭제"
          message={`${member.nickname} 회원을 삭제하시겠습니까?\n삭제된 회원은 복구할 수 없습니다.`}
          onConfirm={handleDelete}
          onCancel={() => setModal(null)}
          confirmLabel={saving ? '처리 중...' : '삭제'}
          danger
        />
      )}

      {/* 정지 해제 확인 */}
      {modal === 'restore' && (
        <ConfirmModal
          title="정지 해제"
          message={`${member.nickname} 회원의 정지를 해제하시겠습니까?`}
          onConfirm={handleRestore}
          onCancel={() => setModal(null)}
          confirmLabel={saving ? '처리 중...' : '해제'}
        />
      )}

      {/* 정지 모달 */}
      {modal === 'suspend' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-bold mb-1">일시 정지</h3>
            <p className="text-sm text-gray-500 mb-4">
              <span className="font-medium text-gray-800">{member.nickname}</span> 회원을 정지합니다.
            </p>

            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">정지 기간</p>
              <div className="flex gap-2 flex-wrap">
                {SUSPEND_DAYS.map((d) => (
                  <button
                    key={d.value}
                    onClick={() => setSuspendDays(d.value)}
                    className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                      suspendDays === d.value
                        ? 'bg-[#1E3A5F] text-white'
                        : 'border text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-2">정지 사유</p>
              <textarea
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] resize-none"
                placeholder="정지 사유를 입력하세요 (선택)"
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setModal(null)}
                disabled={saving}
                className="px-4 py-2 text-sm border rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                취소
              </button>
              <button
                onClick={handleSuspend}
                disabled={saving}
                className="px-4 py-2 text-sm bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg disabled:opacity-50"
              >
                {saving ? '처리 중...' : '정지 적용'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
