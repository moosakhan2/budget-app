'use client'

import { useActionState } from 'react'
import { upsertBudget } from '@/app/actions/budget'

export function BudgetForm({ currentLimit }: { currentLimit: number | null }) {
  const [state, formAction, pending] = useActionState(upsertBudget, null)

  return (
    <form action={formAction} className="bg-white rounded-xl border border-gray-100 p-6">
      {state?.error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {state.error}
        </div>
      )}
      {state?.success && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-700">
          Budget updated!
        </div>
      )}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
          <input
            name="monthlyLimit"
            type="number"
            step="0.01"
            min="0"
            required
            defaultValue={currentLimit ?? ''}
            placeholder="e.g. 3000"
            className="w-full pl-7 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="bg-gray-900 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          {pending ? 'Saving…' : 'Save'}
        </button>
      </div>
      <p className="text-xs text-gray-400 mt-2">Sets the budget limit for the current month.</p>
    </form>
  )
}
