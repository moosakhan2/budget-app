import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { EditExpenseForm } from '@/components/EditExpenseForm'
import { redirect, notFound } from 'next/navigation'

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/login')

  const { id } = await params

  const [expense, tags] = await Promise.all([
    prisma.expense.findUnique({
      where: { id, userId: session.user.id },
      include: { tag: true },
    }),
    prisma.tag.findMany({
      where: { userId: session.user.id },
      orderBy: { name: 'asc' },
    }),
  ])

  if (!expense) notFound()

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Edit Expense</h1>
      <EditExpenseForm expense={expense} tags={tags} />
    </div>
  )
}
