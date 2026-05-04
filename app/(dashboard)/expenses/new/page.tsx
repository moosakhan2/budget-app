import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ExpenseForm } from '@/components/ExpenseForm'
import { redirect } from 'next/navigation'

export default async function NewExpensePage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/login')

  const tags = await prisma.tag.findMany({
    where: { userId: session.user.id },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Add Expense</h1>
      <ExpenseForm tags={tags} />
    </div>
  )
}
