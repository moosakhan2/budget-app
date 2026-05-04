import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { BudgetForm } from '@/components/BudgetForm'
import { TagsManager } from '@/components/TagsManager'

export default async function SettingsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/login')

  const userId = session.user.id
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  const [budget, tags] = await Promise.all([
    prisma.budget.findUnique({
      where: { userId_month_year: { userId, month, year } },
    }),
    prisma.tag.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    }),
  ])

  return (
    <div className="max-w-lg space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-400 mt-1">Manage your budget and tags</p>
      </div>

      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Monthly Budget
        </h2>
        <BudgetForm currentLimit={budget?.monthlyLimit ?? null} />
      </section>

      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Tags
        </h2>
        <TagsManager tags={tags} />
      </section>
    </div>
  )
}
