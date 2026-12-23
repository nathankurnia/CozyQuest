import '../polish.css'
import { BackupProvider } from '@/components/backup/backup-provider'
import { FoundBackup } from '@/components/backup/restore-backup'
import { FocusProvider } from '@/components/focus/focus-provider'
import { FocusScreen } from '@/components/focus/focus-screen'
import { ProfileGate } from '@/components/planner/profile-form'
import { PlannerShell } from '@/components/app-shell/planner-shell'
import { PlannerProvider } from '@/components/planner/planner-provider'
import { Notices, ReminderWatcher } from '@/components/reminders/notices'

export default function PlannerLayout({ children }: { children: React.ReactNode }) {
  return (
    <PlannerProvider>
      <BackupProvider>
        <ProfileGate><FocusProvider><ReminderWatcher /><FocusScreen /><PlannerShell>{children}</PlannerShell></FocusProvider></ProfileGate>
        <Notices />
        <FoundBackup />
      </BackupProvider>
    </PlannerProvider>
  )
}
