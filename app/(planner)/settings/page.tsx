import type { Metadata } from 'next'
import { PageHeader } from '@/components/planner/page-header'
import { SettingsPanel } from '@/components/settings/settings-panel'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Make the planner feel like yours." />
      <SettingsPanel />
    </>
  )
}
