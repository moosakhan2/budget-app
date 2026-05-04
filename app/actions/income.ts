'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

async function syncBudgetFromIncome(userId: string) {
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  const monthStart = new Date(year, now.getMonth(), 1)
  const monthEnd = new Date(year, now.getMonth() + 1, 1)

  const existingBudget = await prisma.budget.findUnique({
    where: { userId_month_year: { userId, month, year } },
  })

  if (existingBudget?.isManualOverride) return

  const incomes = await prisma.income.findMany({
    where: { userId, date: { gte: monthStart, lt: monthEnd } },
  })
  const totalIncome = incomes.reduce((s, i) => s + i.amount, 0)
  if (totalIncome <= 0) return

  await prisma.budget.upsert({
    where: { userId_month_year: { userId, month, year } },
    update: { monthlyLimit: totalIncome },
    create: { userId, month, year, monthlyLimit: totalIncome, isManualOverride: false },
  })

  revalidatePath('/')
  revalidatePath('/settings')
}

export async function createIncome(
  prevState: { error?: string } | null,
  formData: FormData
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  const title = formData.get('title') as string
  const amount = parseFloat(formData.get('amount') as string)
  const date = formData.get('date') as string
  const tagId = (formData.get('tagId') as string) || null

  if (!title || isNaN(amount) || !date) {
    return { error: 'Please fill in all required fields' }
  }

  await prisma.income.create({
    data: { title, amount, date: new Date(date), tagId, userId: session.user.id },
  })

  await syncBudgetFromIncome(session.user.id)
  redirect('/')
}

export async function updateIncome(
  id: string,
  prevState: { error?: string } | null,
  formData: FormData
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  const title = formData.get('title') as string
  const amount = parseFloat(formData.get('amount') as string)
  const date = formData.get('date') as string
  const tagId = (formData.get('tagId') as string) || null

  if (!title || isNaN(amount) || !date) {
    return { error: 'Please fill in all required fields' }
  }

  await prisma.income.update({
    where: { id, userId: session.user.id },
    data: { title, amount, date: new Date(date), tagId },
  })

  await syncBudgetFromIncome(session.user.id)
  redirect('/')
}
