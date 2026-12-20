import '../polish.css'
import { FocusProvider } from '@/components/focus/focus-provider'
import { ProfileGate } from '@/components/planner/profile-form'
import { PlannerShell } from '@/components/app-shell/planner-shell'
import { PlannerProvider } from '@/components/planner/planner-provider'

export default function PlannerLayout({ children }: { children: React.ReactNode }) {
  return (
    <PlannerProvider>
      <ProfileGate><FocusProvider><PlannerShell>{children}</PlannerShell></FocusProvider></ProfileGate>
    </PlannerProvider>
  )
}
