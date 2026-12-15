import {
  Activity,
  BookHeart,
  FileText,
  HeartPulse,
  Pill,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const icons: Record<string, LucideIcon> = {
  profile: UserRound,
  medications: Pill,
  interactions: HeartPulse,
  activity: Activity,
  assistant: Sparkles,
  reports: FileText,
}

type ModulePageProps = {
  title: string
  description: string
  phase: string
  status: string
  icon: keyof typeof icons
}

export default function ModulePage({ title, description, phase, status, icon }: ModulePageProps) {
  const Icon = icons[icon] ?? BookHeart

  return (
    <>
      <div className="page-heading">
        <p className="page-eyebrow">{phase} · Planned area</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <section className="module-empty" aria-label={`${title} status`}>
        <div>
          <div className="empty-icon"><Icon size={25} /></div>
          <h2>This area is planned, not active yet</h2>
          <p>We’ll add this feature in {phase}. No health information is being collected or shown here yet.</p>
          <span className="phase-tag">{status}</span>
        </div>
      </section>
      <p className="safety-footnote"><ShieldCheck size={15} /> This preview contains no real health readings or medication records.</p>
    </>
  )
}
