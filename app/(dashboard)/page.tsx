import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { toggleExpensePaid } from '@/app/actions/expenses'
import { InsightsCard, InsightsCardSkeleton } from '@/components/InsightsCard'
import Link from 'next/link'
import { Suspense } from 'react'

function fmt(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

function fmtDate(date: Date | string) {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function sameDay(a: Date | string, b: Date | string) {
  const d1 = new Date(a)
  const d2 = new Date(b)
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  )
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null

  const userId = session.user.id
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const todayStart = new Date(year, now.getMonth(), now.getDate())
  const fiveDaysLater = new Date(todayStart)
  fiveDaysLater.setDate(todayStart.getDate() + 5)

  const monthStart = new Date(year, now.getMonth(), 1)
  const monthEnd = new Date(year, now.getMonth() + 1, 1)

  const [upcomingExpenses, monthlyExpenses, monthlyIncomes, budget] = await Promise.all([
    prisma.expense.findMany({
      where: { userId, dueDate: { gte: todayStart, lt: fiveDaysLater } },
      include: { tag: true },
      orderBy: { dueDate: 'asc' },
    }),
    prisma.expense.findMany({
      where: { userId, dueDate: { gte: monthStart, lt: monthEnd } },
      include: { tag: true },
      orderBy: { dueDate: 'asc' },
    }),
    prisma.income.findMany({
      where: { userId, date: { gte: monthStart, lt: monthEnd } },
      include: { tag: true },
      orderBy: { date: 'desc' },
    }),
    prisma.budget.findUnique({
      where: { userId_month_year: { userId, month, year } },
    }),
  ])

  const totalExpenses = monthlyExpenses.reduce((s, e) => s + e.amount, 0)
  const totalIncome = monthlyIncomes.reduce((s, i) => s + i.amount, 0)
  const budgetLimit = budget?.monthlyLimit ?? null
  const spendingPct = budgetLimit ? (totalExpenses / budgetLimit) * 100 : null

  const calendarDays = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(todayStart)
    d.setDate(todayStart.getDate() + i)
    return d
  })

  const monthName = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-8">
      {/* Budget warning */}
      {spendingPct !== null && spendingPct >= 80 && (
        <div
          className={`p-4 rounded-xl border text-sm font-medium ${
            spendingPct >= 100
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {spendingPct >= 100
            ? `Over budget — you've spent ${fmt(totalExpenses)} of your ${fmt(budgetLimit!)} limit.`
            : `Heads up — you've used ${Math.round(spendingPct)}% of your ${fmt(budgetLimit!)} monthly budget.`}
        </div>
      )}

      {/* 5-day calendar strip */}
      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Upcoming Payments
        </h2>
        <div className="grid grid-cols-5 gap-3">
          {calendarDays.map((day) => {
            const dayExpenses = upcomingExpenses.filter((e) => sameDay(e.dueDate, day))
            const isToday = sameDay(day, now)
            return (
              <div
                key={day.toISOString()}
                className={`bg-white rounded-xl border p-4 ${
                  isToday ? 'border-gray-900' : 'border-gray-100'
                }`}
              >
                <div className="mb-3">
                  <div className={`text-xs font-medium ${isToday ? 'text-gray-900' : 'text-gray-400'}`}>
                    {day.toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div className={`text-xl font-semibold leading-tight ${isToday ? 'text-gray-900' : 'text-gray-500'}`}>
                    {day.getDate()}
                  </div>
                </div>
                <div className="space-y-2">
                  {dayExpenses.length === 0 ? (
                    <p className="text-xs text-gray-300">—</p>
                  ) : (
                    dayExpenses.map((expense) => (
                      <div key={expense.id}>
                        <div className="flex items-center gap-1">
                          {expense.tag && (
                            <span
                              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: expense.tag.color }}
                            />
                          )}
                          <span className="text-xs font-medium text-gray-700 truncate">{expense.title}</span>
                        </div>
                        <div className="text-xs text-gray-400 pl-2.5">{fmt(expense.amount)}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Monthly overview */}
      <section>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          {monthName} Overview
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Income</p>
            <p className="text-2xl font-semibold text-emerald-600 mt-2">{fmt(totalIncome)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Expenses</p>
            <p className="text-2xl font-semibold text-gray-900 mt-2">{fmt(totalExpenses)}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Budget</p>
            {budgetLimit !== null ? (
              <>
                <p className="text-2xl font-semibold text-gray-900 mt-2">{fmt(budgetLimit)}</p>
                <div className="mt-3 w-full bg-gray-100 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all ${
                      spendingPct! >= 100
                        ? 'bg-red-500'
                        : spendingPct! >= 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(spendingPct!, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  {fmt(Math.max(0, budgetLimit - totalExpenses))} remaining
                </p>
              </>
            ) : (
              <>
                <p className="text-2xl font-semibold text-gray-300 mt-2">—</p>
                <Link href="/settings" className="text-xs text-gray-400 hover:text-gray-600 mt-1 inline-block">
                  Set a budget →
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Expense list */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            {monthName} Expenses
          </h2>
          <Link
            href="/expenses/new"
            className="text-xs font-semibold text-gray-900 hover:text-gray-500 transition-colors"
          >
            + Add expense
          </Link>
        </div>

        {monthlyExpenses.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <p className="text-sm text-gray-400">No expenses this month.</p>
            <Link
              href="/expenses/new"
              className="text-sm font-medium text-gray-900 hover:underline mt-2 inline-block"
            >
              Add your first expense →
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            {monthlyExpenses.map((expense, i) => (
              <div
                key={expense.id}
                className={`flex items-center justify-between px-6 py-4 ${
                  i < monthlyExpenses.length - 1 ? 'border-b border-gray-50' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {expense.tag ? (
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: expense.tag.color }}
                    />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full bg-gray-200 flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{expense.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-xs text-gray-400">Due {fmtDate(expense.dueDate)}</p>
                      {expense.tag && (
                        <span
                          className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium"
                          style={{
                            backgroundColor: expense.tag.color + '22',
                            color: expense.tag.color,
                          }}
                        >
                          {expense.tag.name}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-sm font-semibold text-gray-900">{fmt(expense.amount)}</span>
                  <form action={toggleExpensePaid.bind(null, expense.id, !expense.paid)}>
                    <button
                      type="submit"
                      className={`text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                        expense.paid
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}
                    >
                      {expense.paid ? 'Paid' : 'Unpaid'}
                    </button>
                  </form>
                  <Link
                    href={`/expenses/${expense.id}/edit`}
                    className="text-xs text-gray-400 hover:text-gray-700 transition-colors"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Income list */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            {monthName} Income
          </h2>
          <Link
            href="/income/new"
            className="text-xs font-semibold text-gray-900 hover:text-gray-500 transition-colors"
          >
            + Add income
          </Link>
        </div>

        {monthlyIncomes.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center">
            <p className="text-sm text-gray-400">No income recorded this month.</p>
            <Link
              href="/income/new"
              className="text-sm font-medium text-gray-900 hover:underline mt-2 inline-block"
            >
              Add your first income →
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
            {monthlyIncomes.map((income, i) => (
              <div
                key={income.id}
                className={`flex items-center justify-between px-6 py-4 ${
                  i < monthlyIncomes.length - 1 ? 'border-b border-gray-50' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {income.tag ? (
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: income.tag.color }}
                    />
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{income.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-xs text-gray-400">{fmtDate(income.date)}</p>
                      {income.tag ? (
                        <span
                          className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium"
                          style={{
                            backgroundColor: income.tag.color + '22',
                            color: income.tag.color,
                          }}
                        >
                          {income.tag.name}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700">
                          Income
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-sm font-semibold text-emerald-600">+{fmt(income.amount)}</span>
                  <Link
                    href={`/income/${income.id}/edit`}
                    className="text-xs text-gray-400 hover:text-gray-700 transition-colors"
                  >
                    Edit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Insights */}
      <Suspense fallback={<InsightsCardSkeleton />}>
        <InsightsCard
          userId={userId}
          totalIncome={totalIncome}
          totalExpenses={totalExpenses}
          budgetLimit={budgetLimit}
          upcomingExpenses={upcomingExpenses}
          month={monthName}
        />
      </Suspense>
    </div>
  )
}
