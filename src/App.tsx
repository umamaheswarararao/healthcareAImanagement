import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import './App.css'
import AppShell from './components/AppShell'
import ModulePage from './pages/ModulePage'
import MedicationsPage from './pages/MedicationsPage'
import ProfilePage from './pages/ProfilePage'

const OverviewPage = lazy(() => import('./pages/OverviewPage'))
const InteractionsPage = lazy(() => import('./pages/InteractionsPage'))

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Suspense fallback={<div className="page-loading">Loading overview…</div>}><OverviewPage /></Suspense>} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="medications" element={<MedicationsPage />} />
        <Route path="interactions" element={<Suspense fallback={<div className="page-loading">Loading interaction checker…</div>}><InteractionsPage /></Suspense>} />
        <Route path="activity" element={<ModulePage title="Activity and goals" description="Review activity patterns and personal wellness goals." phase="Phase 10" status="Planned" icon="activity" />} />
        <Route path="assistant" element={<ModulePage title="Health assistant" description="A future place to explore grounded health information." phase="Phase 12" status="Planned" icon="assistant" />} />
        <Route path="reports" element={<ModulePage title="Reports" description="Summaries and exports will be added when reporting is built." phase="Phase 13" status="Planned" icon="reports" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
