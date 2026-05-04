import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { IncomeForm } from '@/components/IncomeForm'
import { redirect } from 'next/navigation'

export default async function NewIncomePage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/login')

  const tags = await prisma.tag.findMany({
    where: { userId: session.user.id },
    orderBy: { name: 'asc' },
  })

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold text-gray-900 mb-6">Add Income</h1>
      <IncomeForm tags={tags} />
    </div>
  )
}
