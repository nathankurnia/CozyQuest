import { Mail } from 'lucide-react'
import type { Metadata } from 'next'
import { MailBox } from '@/components/mail/mail-box'
import { PageHeader } from '@/components/planner/page-header'

export const metadata: Metadata = { title: 'Mail' }

export default function MailPage() {
  return (
    <>
      <PageHeader icon={Mail} title="Mail" description="Your important messages, beside your plans." />
      <MailBox />
    </>
  )
}
