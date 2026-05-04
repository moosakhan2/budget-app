'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function createExpense(
  prevState: { error?: string } | null,
  formData: FormData
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  const title = formData.get('title') as string
  const amount = parseFloat(formData.get('amount') as string)
  const dueDate = formData.get('dueDate') as string
  const tagId = (formData.get('tagId') as string) || null
  const paid = formData.get('paid') === 'on'

  if (!title || isNaN(amount) || !dueDate) {
    return { error: 'Please fill in all required fields' }
  }

  await prisma.expense.create({
    data: {
      title,
      amount,
      dueDate: new Date(dueDate),
      tagId,
      paid,
      userId: session.user.id,
    },
  })

  redirect('/')
}

export async function toggleExpensePaid(id: string, paid: boolean) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  await prisma.expense.update({
    where: { id, userId: session.user.id },
    data: { paid },
  })

  revalidatePath('/')
}

export async function updateExpense(
  id: string,
  prevState: { error?: string } | null,
  formData: FormData
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  const title = formData.get('title') as string
  const amount = parseFloat(formData.get('amount') as string)
  const dueDate = formData.get('dueDate') as string
  const tagId = (formData.get('tagId') as string) || null
  const paid = formData.get('paid') === 'on'

  if (!title || isNaN(amount) || !dueDate) {
    return { error: 'Please fill in all required fields' }
  }

  await prisma.expense.update({
    where: { id, userId: session.user.id },
    data: { title, amount, dueDate: new Date(dueDate), tagId, paid },
  })

  redirect('/')
}

export async function deleteExpense(id: string) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  await prisma.expense.delete({
    where: { id, userId: session.user.id },
  })

  revalidatePath('/')
}
