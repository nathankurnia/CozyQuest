import Link from 'next/link'
import { allItems } from '@/components/app-shell/nav-items'
import gamePages from '@/lib/game-pages.json'

export default function AdminPage() {
  return <section><h1 className="mb-6 font-display text-3xl font-bold">Admin</h1>
    <nav aria-label="Admin pages" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {allItems.map(({ href, label, icon: Icon }) => <Link key={href}
        href={gamePages.routes.includes(href) ? '/admin' + href : href}
        className="paper flex items-center gap-3 rounded-xl border p-5 font-semibold hover:bg-secondary">
        <Icon className="size-5" />{label}</Link>)}
    </nav></section>
}
