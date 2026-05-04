'use server'

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function createTag(
  prevState: { error?: string } | null,
  formData: FormData
) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  const name = formData.get('name') as string
  const color = formData.get('color') as string

  if (!name || !color) {
    return { error: 'Name and color are required' }
  }

  await prisma.tag.create({
    data: { name, color, userId: session.user.id },
  })

  revalidatePath('/settings')
  return null
}

export async function deleteTag(id: string) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthorized')

  await prisma.tag.delete({
    where: { id, userId: session.user.id },
  })

  revalidatePath('/settings')
  revalidatePath('/')
}
