import {
  Activity,
  ArrowRight,
  FileText,
  HeartPulse,
  Home,
  Pill,
  ShieldCheck,
  Sparkles,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router'

const navigation: { label: string; to: string; icon: LucideIcon }[] = [
  { label: 'Overview', to: '/', icon: Home },
  { label: 'Health profile', to: '/profile', icon: UserRound },
  { label: 'Medications', to: '/medications', icon: Pill },
  { label: 'Interactions', to: '/interactions', icon: HeartPulse },
  { label: 'Activity & goals', to: '/activity', icon: Activity },
  { label: 'Health assistant', to: '/assistant', icon: Sparkles },
  { label: 'Reports', to: '/reports', icon: FileText },
]

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark" aria-hidden="true"><HeartPulse size={21} strokeWidth={2.1} /></div>
      <div>
        <div className="brand-name">Health Monitor</div>
        <div className="brand-caption">Your personal health space</div>
      </div>
    </div>
  )
}

function NavigationLinks({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav className={mobile ? 'mobile-nav' : 'main-nav'} aria-label="Main navigation">
      {navigation.map(({ label, to, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
        >
          <span className="nav-link-icon"><Icon size={17} strokeWidth={1.9} /></span>
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default function AppShell() {
  const location = useLocation()
  const currentPage = navigation.find((item) => item.to === location.pathname)

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <p className="nav-label">YOUR CARE</p>
        <NavigationLinks />
        <div className="sidebar-bottom">
          <div className="privacy-note">
            <ShieldCheck size={17} aria-hidden="true" />
            <p><strong>Built with care</strong>Private health tools are being added step by step.</p>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="mobile-brand"><div className="brand-mark"><HeartPulse size={17} /></div>Health Monitor</div>
          <div className="breadcrumb"><span>Workspace</span><ArrowRight size={13} /><strong>{currentPage?.label ?? 'Overview'}</strong></div>
          <span className="preview-label"><span className="preview-dot" />Project preview</span>
        </header>
        <NavigationLinks mobile />
        <main className="page-content"><Outlet /></main>
      </div>
    </div>
  )
}
