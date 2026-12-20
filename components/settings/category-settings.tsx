'use client'

import { useState } from 'react'
import { Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { CategoryChip } from '@/components/planner/category-chip'
import { CategoryEditor } from '@/components/planner/category-field'
import { PlannerCard } from '@/components/planner/planner-card'
import { usePlanner } from '@/components/planner/planner-provider'
import { Button } from '@/components/ui/button'
import type { Category } from '@/lib/planner/types'

export function CategorySettings() {
  const { categories, preferences, deleteCategory } = usePlanner()
  const [editing, setEditing] = useState<string | null>(null)
  const own = preferences.categories ?? []
  const builtIn = categories.filter((c) => !own.some((o) => o.id === c.id))

  function remove(category: Category) {
    if (window.confirm(`Delete “${category.label}”? Its events and tasks will move to Personal.`)) void deleteCategory(category.id)
  }

  return (
    <PlannerCard title="Categories" icon={Tags}>
      <ul className="flex flex-wrap gap-2">
        {builtIn.map((c) => <li key={c.id}><CategoryChip categoryId={c.id} /></li>)}
      </ul>
      <h3 className="mt-4 mb-2 text-sm font-semibold">Your categories</h3>
      <ul className="grid gap-1.5">
        {own.map((c) => (
          <li key={c.id}>
            {editing === c.id ? <CategoryEditor category={c} onDone={() => setEditing(null)} /> : (
              <div className="flex items-center gap-1">
                <span className="min-w-0 flex-1"><CategoryChip categoryId={c.id} /></span>
                <Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.label}`} onClick={() => setEditing(c.id)}><Pencil /></Button>
                <Button variant="ghost" size="icon-sm" className="hover:text-destructive" aria-label={`Delete ${c.label}`} onClick={() => remove(c)}><Trash2 /></Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing === 'new'
        ? <div className="mt-1.5"><CategoryEditor onDone={() => setEditing(null)} /></div>
        : <Button variant="outline" size="sm" className="mt-1.5" onClick={() => setEditing('new')}><Plus /> Add category</Button>}
    </PlannerCard>
  )
}
