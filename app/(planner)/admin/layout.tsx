import { AdminGate } from '@/components/game/admin-gate'

export default function AdminLayout({children}: {children: React.ReactNode}) {
  return <AdminGate>{children}</AdminGate>
}
