'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

const NAV = [
  { href: '/', label: '대시보드', icon: '📊' },
  { href: '/members', label: '회원 관리', icon: '👥' },
  { href: '/posts', label: '게시글 관리', icon: '📝' },
  { href: '/boards', label: '게시판 관리', icon: '📋' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' })
    router.push('/login')
  }

  return (
    <aside className="w-60 min-h-screen bg-[#1E3A5F] text-white flex flex-col">
      <div className="p-6 border-b border-blue-800">
        <h1 className="text-lg font-bold">SYS 관리자</h1>
        <p className="text-xs text-blue-300 mt-1">Robot Registry Admin</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {NAV.map(({ href, label, icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-colors ${
                active ? 'bg-blue-700 text-white' : 'text-blue-200 hover:bg-blue-800'
              }`}
            >
              <span>{icon}</span>
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-blue-800">
        <button
          onClick={handleLogout}
          className="w-full text-sm text-blue-300 hover:text-white transition-colors text-left px-4 py-2"
        >
          로그아웃
        </button>
      </div>
    </aside>
  )
}
