'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TONE_STYLES } from '@/lib/planner/categories'
import type { Category, CategoryId, CategoryTone } from '@/lib/planner/types'
import { cn } from '@/lib/utils'
import { FieldBlock } from './event-form-dialog'
import { usePlanner } from './planner-provider'

const TONES = Object.keys(TONE_STYLES) as CategoryTone[]

/** Creates or renames a category. Not a form element, because it also sits inside other forms. */
export function CategoryEditor({ category, onDone }: { category?: Category; onDone: (id?: CategoryId) => void }) {
  const { categories, saveCategory } = usePlanner()
  const [label, setLabel] = useState(category?.label ?? '')
  const [tone, setTone] = useState<CategoryTone>(category?.tone ?? 'forest')
  const [error, setError] = useState('')

  async function save() {
    const name = label.trim()
    if (!name) return setError('Give your category a name.')
    if (categories.some((c) => c.id !== category?.id && c.label.toLowerCase() === name.toLowerCase())) {
      return setError('You already have a category with this name.')
    }
    onDone(await saveCategory({ id: category?.id, label: name, tone }))
  }

  return (
    <div role="group" aria-label={category ? `Edit ${category.label}` : 'New category'} className="grid gap-2.5 rounded-xl border bg-background/70 p-3">
      <Input
        aria-label="Category name"
        placeholder="e.g. Bills"
        value={label}
        maxLength={24}
        autoFocus
        aria-invalid={!!error}
        onChange={(event) => {
          setLabel(event.target.value)
          setError('')
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          void save()
        }}
        className="h-9 bg-card"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Color" className="flex gap-1.5">
          {TONES.map((id) => (
            <button key={id} type="button" aria-label={id} title={id} aria-pressed={tone === id} onClick={() => setTone(id)}
              className={cn('size-7 rounded-full border-2 border-card outline-none ring-offset-1 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:ring-2 aria-pressed:ring-foreground', TONE_STYLES[id].dot)} />
          ))}
        </div>
        <div className="flex gap-1.5">
          <Button type="button" size="sm" variant="ghost" onClick={() => onDone()}>Cancel</Button>
          <Button type="button" size="sm" onClick={save}>{category ? 'Save' : 'Add category'}</Button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    </div>
  )
}

/** The category picker of the event and task forms. */
export function CategoryField({ id, value, onChange }: { id: string; value: CategoryId; onChange: (id: CategoryId) => void }) {
  const { categories } = usePlanner()
  const [adding, setAdding] = useState(false)
  const items = categories.map((c) => ({ value: c.id, label: c.label }))

  return (
    <FieldBlock id={id} label="Category">
      <div className="flex gap-1.5">
        <Select items={items} value={value} onValueChange={(v) => v && onChange(v)}>
          <SelectTrigger id={id} className="w-full min-w-0 rounded-xl bg-background data-[size=default]:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" size="icon" className="size-10 rounded-xl" aria-label="New category" title="New category"
          aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Plus aria-hidden="true" />
        </Button>
      </div>
      {adding && (
        <CategoryEditor onDone={(created) => {
          if (created) onChange(created)
          setAdding(false)
        }} />
      )}
    </FieldBlock>
  )
}
