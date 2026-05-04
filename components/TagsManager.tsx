'use client'

import { useActionState } from 'react'
import { createTag, deleteTag } from '@/app/actions/tags'
import type { Tag } from '@prisma/client'

export function TagsManager({ tags }: { tags: Tag[] }) {
  const [state, formAction, pending] = useActionState(createTag, null)

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-6">
      {tags.length > 0 && (
        <div>
          <p className="text-sm font-medium text-gray-700 mb-3">Existing Tags</p>
          <div className="space-y-2.5">
            {tags.map((tag) => (
              <div key={tag.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-4 h-4 rounded-full flex-shrink-0 border border-black/10"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="text-sm text-gray-700">{tag.name}</span>
                </div>
                <form action={deleteTag.bind(null, tag.id)}>
                  <button
                    type="submit"
                    className="text-xs text-gray-300 hover:text-red-500 transition-colors"
                  >
                    Delete
                  </button>
                </form>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-sm font-medium text-gray-700 mb-3">
          {tags.length === 0 ? 'Add your first tag' : 'Add New Tag'}
        </p>
        {state?.error && (
          <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
            {state.error}
          </div>
        )}
        <form action={formAction} className="flex gap-3">
          <input
            name="name"
            type="text"
            required
            placeholder="Tag name"
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent"
          />
          <div className="relative">
            <input
              name="color"
              type="color"
              defaultValue="#6366f1"
              className="h-10 w-12 px-1 py-1 border border-gray-200 rounded-lg cursor-pointer"
            />
          </div>
          <button
            type="submit"
            disabled={pending}
            className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
          >
            Add
          </button>
        </form>
      </div>
    </div>
  )
}
