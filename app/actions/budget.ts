'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function upsertBudget(
  prevState: { error?: string; success?: boolean } | null,
  formData: FormData
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  const monthlyLimit = parseFloat(formData.get('monthlyLimit') as string)

  if (isNaN(monthlyLimit) || monthlyLimit < 0) {
    return { error: 'Please enter a valid amount', success: false }
  }

  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  await prisma.budget.upsert({
    where: {
      userId_month_year: {
        userId: session.user.id,
        month,
        year,
      },
    },
    update: { monthlyLimit, isManualOverride: true },
    create: {
      userId: session.user.id,
      month,
      year,
      monthlyLimit,
      isManualOverride: true,
    },
  })

  revalidatePath('/')
  revalidatePath('/settings')
  return { success: true }
}
