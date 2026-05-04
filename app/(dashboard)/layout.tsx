import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { LogoutButton } from '@/components/LogoutButton'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="text-base font-bold text-gray-900 tracking-tight">
              Budget
            </Link>
            <nav className="flex items-center gap-6">
              <Link href="/" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                Dashboard
              </Link>
              <Link href="/expenses/new" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                Add Expense
              </Link>
              <Link href="/income/new" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                Add Income
              </Link>
              <Link href="/settings" className="text-sm text-gray-500 hover:text-gray-900 transition-colors">
                Settings
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">{session.user.name ?? session.user.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-8 py-8">
        {children}
      </main>
    </div>
  )
}
