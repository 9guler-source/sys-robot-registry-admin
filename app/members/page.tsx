'use client'
import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import AdminLayout from '@/components/AdminLayout'

const FILTERS = [
  { key: 'all', label: '전체' },
  { key: 'regular', label: '일반회원' },
  { key: 'associate', label: '준회원' },
  { key: 'suspended', label: '정지' },
  { key: 'deleted', label: '삭제' },
]

interface Member {
  id: string
  nickname: string
  email: string
  member_type: string
  status: string
  created_at: string
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/admin/members?page=${page}&search=${encodeURIComponent(search)}&filter=${filter}`)
    const json = await res.json()
    setMembers(json.data ?? [])
    setTotal(json.total ?? 0)
    setLoading(false)
  }, [page, search, filter])

  useEffect(() => { load() }, [load])

  const statusBadge = (s: string) => {
    const map: Record<string, string> = { active: 'bg-green-100 text-green-700', suspended: 'bg-red-100 text-red-700', deleted: 'bg-gray-200 text-gray-500' }
    return <span className={`px-2 py-0.5 rounded text-xs font-medium ${map[s] ?? 'bg-gray-100'}`}>{s}</span>
  }

  return (
    <AdminLayout>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">회원 관리 <span className="text-base font-normal text-gray-500">({total}명)</span></h2>
      <div className="flex gap-3 mb-4 flex-wrap">
        <input
          type="text"
          placeholder="닉네임 또는 이메일 검색"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] w-60"
        />
        <div className="flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => { setFilter(f.key); setPage(1) }}
              className={`px-3 py-2 text-sm rounded-lg transition-colors ${filter === f.key ? 'bg-[#1E3A5F] text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 text-gray-600">닉네임</th>
              <th className="text-left px-4 py-3 text-gray-600">이메일</th>
              <th className="text-left px-4 py-3 text-gray-600">유형</th>
              <th className="text-left px-4 py-3 text-gray-600">상태</th>
              <th className="text-left px-4 py-3 text-gray-600">가입일</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400">로딩 중...</td></tr>
            ) : members.map((m) => (
              <tr key={m.id} className="border-b last:border-0 hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{m.nickname}</td>
                <td className="px-4 py-3 text-gray-600">{m.email}</td>
                <td className="px-4 py-3 text-gray-600">{m.member_type}</td>
                <td className="px-4 py-3">{statusBadge(m.status)}</td>
                <td className="px-4 py-3 text-gray-400">{new Date(m.created_at).toLocaleDateString('ko-KR')}</td>
                <td className="px-4 py-3">
                  <Link href={`/members/${m.id}`} className="text-[#1E3A5F] hover:underline text-xs">상세</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-center gap-2 mt-4">
        {Array.from({ length: Math.ceil(total / 20) }, (_, i) => i + 1).slice(0, 10).map((p) => (
          <button
            key={p}
            onClick={() => setPage(p)}
            className={`px-3 py-1.5 text-sm rounded ${page === p ? 'bg-[#1E3A5F] text-white' : 'bg-white border text-gray-600 hover:bg-gray-50'}`}
          >
            {p}
          </button>
        ))}
      </div>
    </AdminLayout>
  )
}
