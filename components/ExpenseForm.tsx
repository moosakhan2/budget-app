'use client'

import { useActionState } from 'react'
import { createExpense } from '@/app/actions/expenses'
import type { Tag } from '@prisma/client'
import Link from 'next/link'

export function ExpenseForm({ tags }: { tags: Tag[] }) {
  const [state, formAction, pending] = useActionState(createExpense, null)
  const today = new Date().toISOString().split('T')[0]

  return (
    <form action={formAction} className="bg-white rounded-xl border border-gray-100 p-6 space-y-5">
      {state?.error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {state.error}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
        <input
          name="title"
          type="text"
          required
          placeholder="e.g. Rent, Electricity bill"
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
          <input
            name="amount"
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="0.00"
            className="w-full pl-7 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
        <input
          name="dueDate"
          type="date"
          required
          defaultValue={today}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Tag</label>
        <select
          name="tagId"
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent bg-white"
        >
          <option value="">No tag</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
        {tags.length === 0 && (
          <p className="text-xs text-gray-400 mt-1">
            <Link href="/settings" className="hover:text-gray-600 underline underline-offset-2">
              Create tags in Settings →
            </Link>
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <input
          name="paid"
          type="checkbox"
          id="paid"
          className="w-4 h-4 rounded border-gray-300 accent-gray-900"
        />
        <label htmlFor="paid" className="text-sm font-medium text-gray-700">
          Already paid
        </label>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 bg-gray-900 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          {pending ? 'Adding…' : 'Add Expense'}
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </Link>
      </div>
    </form>
  )
}
