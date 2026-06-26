'use client'
import { useEffect, useState } from 'react'
import AdminLayout from '@/components/AdminLayout'

interface DashboardData {
  totalMembers: number
  regularMembers: number
  associateMembers: number
  suspendedMembers: number
  totalPosts: number
  todayPosts: number
  recentMembers: { id: string; nickname: string; email: string; member_type: string; created_at: string }[]
  recentPosts: { id: string; title: string; author_nickname: string; created_at: string }[]
}

function StatCard({ label, value, color }: { label: string; value: number | null; color: string }) {
  return (
    <div className={`bg-white rounded-xl p-6 border-l-4 ${color}`}>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-3xl font-bold text-gray-900 mt-1">{value ?? '-'}</p>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null)

  useEffect(() => {
    fetch('/api/admin/dashboard').then((r) => r.json()).then(setData)
  }, [])

  return (
    <AdminLayout>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">대시보드</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <StatCard label="전체 회원" value={data?.totalMembers ?? null} color="border-blue-500" />
        <StatCard label="일반회원" value={data?.regularMembers ?? null} color="border-green-500" />
        <StatCard label="준회원" value={data?.associateMembers ?? null} color="border-yellow-500" />
        <StatCard label="정지 회원" value={data?.suspendedMembers ?? null} color="border-red-500" />
        <StatCard label="전체 게시글" value={data?.totalPosts ?? null} color="border-purple-500" />
        <StatCard label="오늘 게시글" value={data?.todayPosts ?? null} color="border-indigo-500" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-4">최근 가입 회원</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 border-b">
                <th className="text-left py-2">닉네임</th>
                <th className="text-left py-2">유형</th>
                <th className="text-left py-2">가입일</th>
              </tr>
            </thead>
            <tbody>
              {data?.recentMembers?.map((m) => (
                <tr key={m.id} className="border-b last:border-0">
                  <td className="py-2">{m.nickname}</td>
                  <td className="py-2 text-gray-600">{m.member_type}</td>
                  <td className="py-2 text-gray-400">{new Date(m.created_at).toLocaleDateString('ko-KR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <h3 className="font-semibold text-gray-800 mb-4">최근 게시글</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 border-b">
                <th className="text-left py-2">제목</th>
                <th className="text-left py-2">작성자</th>
                <th className="text-left py-2">작성일</th>
              </tr>
            </thead>
            <tbody>
              {data?.recentPosts?.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2 max-w-[150px] truncate">{p.title}</td>
                  <td className="py-2 text-gray-600">{p.author_nickname}</td>
                  <td className="py-2 text-gray-400">{new Date(p.created_at).toLocaleDateString('ko-KR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}
