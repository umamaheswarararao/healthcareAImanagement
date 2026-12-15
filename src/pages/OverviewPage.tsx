import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  Footprints,
  HeartPulse,
  Pill,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router'

type Period = '7 days' | '30 days' | '90 days'

const activitySamples: Record<Period, { label: string; steps: number }[]> = {
  '7 days': [
    { label: 'Mon', steps: 4200 }, { label: 'Tue', steps: 6100 },
    { label: 'Wed', steps: 5200 }, { label: 'Thu', steps: 7300 },
    { label: 'Fri', steps: 6800 }, { label: 'Sat', steps: 9100 },
    { label: 'Sun', steps: 4800 },
  ],
  '30 days': [
    { label: 'Week 1', steps: 28400 }, { label: 'Week 2', steps: 35100 },
    { label: 'Week 3', steps: 32700 }, { label: 'Week 4', steps: 38900 },
  ],
  '90 days': [
    { label: 'Sep', steps: 112000 }, { label: 'Oct', steps: 126500 },
    { label: 'Nov', steps: 119800 },
  ],
}

const adherenceSample = [
  { name: 'Taken', value: 92 },
  { name: 'Not logged', value: 8 },
]

const metricCards = [
  { label: 'Medication adherence', value: '92%', detail: 'sample over the last 7 days', icon: Pill, color: 'leaf' },
  { label: 'Steps recorded', value: '43.5k', detail: 'sample total this week', icon: Footprints, color: 'olive' },
  { label: 'Active routines', value: '3', detail: 'sample medication routines', icon: CalendarDays, color: 'blue' },
  { label: 'Upcoming reminders', value: '2', detail: 'sample reminders today', icon: Clock3, color: 'peach' },
]

export default function OverviewPage() {
  const [period, setPeriod] = useState<Period>('7 days')
  const [showSample, setShowSample] = useState(true)
  const chartData = useMemo(() => activitySamples[period], [period])

  return (
    <>
      <div className="dashboard-title-row">
        <div className="page-heading">
          <p className="page-eyebrow">Overview</p>
          <h1>Your health overview</h1>
          <p>A simple snapshot of routines and activity, with the option to explore an illustrative preview.</p>
        </div>
        <Link to="/profile" className="dashboard-profile-link"><span><Sparkles size={16} /></span>Set up your profile <ArrowRight size={14} /></Link>
      </div>

      <section className={`sample-banner${showSample ? '' : ' muted'}`} aria-live="polite">
        <div className="sample-banner-icon"><ShieldCheck size={18} /></div>
        <div className="sample-banner-copy">
          <strong>{showSample ? 'Illustrative demo data is on' : 'Personal data is not connected yet'}</strong>
          <span>{showSample ? 'These example values are not your records. No personal health data is being shown.' : 'Turn on the sample preview to see how dashboard summaries will look.'}</span>
        </div>
        <button className="sample-toggle" type="button" aria-pressed={showSample} onClick={() => setShowSample((visible) => !visible)}>
          {showSample ? 'Hide sample data' : 'Show sample preview'}
        </button>
      </section>

      <section className="metric-grid" aria-label="Health summary cards">
        {metricCards.map((metric) => (
          <article className={`dashboard-metric${showSample ? '' : ' empty'}`} key={metric.label}>
            <div className={`metric-icon ${metric.color}`}><metric.icon size={19} strokeWidth={1.9} /></div>
            <p className="metric-label">{metric.label}<span className="sample-mark">{showSample ? 'Demo' : 'No data'}</span></p>
            <p className="metric-value">{showSample ? metric.value : '—'}</p>
            <p className="metric-detail">{showSample ? metric.detail : 'Available when your records are connected'}</p>
          </article>
        ))}
      </section>

      <section className="dashboard-grid" aria-label="Health activity summaries">
        <article className="dashboard-panel activity-panel">
          <div className="panel-heading">
            <div>
              <p className="panel-kicker"><Activity size={14} /> MOVEMENT</p>
              <h2>Activity overview</h2>
              <p className="panel-description">Step totals across the selected period</p>
            </div>
            <div className="period-switch" role="group" aria-label="Choose activity period">
              {(['7 days', '30 days', '90 days'] as Period[]).map((option) => (
                <button key={option} type="button" aria-pressed={period === option} className={period === option ? 'selected' : ''} onClick={() => setPeriod(option)}>
                  {option.replace(' days', 'd')}
                </button>
              ))}
            </div>
          </div>
          {showSample ? (
            <div className="chart-wrap" aria-label={`Demo step data for ${period}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 12, right: 8, bottom: 0, left: -14 }}>
                  <CartesianGrid vertical={false} stroke="#e9eee7" strokeDasharray="4 5" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#8a948b', fontSize: 11 }} dy={8} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#9aa39b', fontSize: 10 }} tickFormatter={(value: number) => value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)} />
                  <Tooltip cursor={{ fill: '#f2f6f0' }} contentStyle={{ border: '1px solid #e4ebe1', borderRadius: 10, boxShadow: '0 8px 24px rgb(45 69 47 / 8%)', fontSize: 12 }} formatter={(value) => [`${Number(value).toLocaleString()} steps`, 'Demo total']} />
                  <Bar dataKey="steps" fill="#4c6c4b" radius={[6, 6, 2, 2]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="chart-empty"><div className="empty-chart-icon"><Footprints size={22} /></div><strong>No activity data yet</strong><span>Your activity summaries will appear here when this feature is connected.</span></div>
          )}
          <div className="chart-footnote"><span className="chart-legend-dot" /> {showSample ? 'Illustrative example · steps' : 'No records connected'} <span className="chart-period-label">{period}</span></div>
        </article>

        <article className="dashboard-panel routine-panel">
          <div className="panel-heading compact">
            <div>
              <p className="panel-kicker"><Pill size={14} /> MEDICATIONS</p>
              <h2>Routine snapshot</h2>
              <p className="panel-description">A sample view of dose logs</p>
            </div>
            <Link className="panel-link" to="/medications" aria-label="Open medication area"><ArrowRight size={16} /></Link>
          </div>
          {showSample ? (
            <>
              <div className="adherence-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={adherenceSample} dataKey="value" nameKey="name" innerRadius="73%" outerRadius="92%" startAngle={90} endAngle={-270} paddingAngle={2} stroke="none">
                      <Cell fill="#4c6c4b" />
                      <Cell fill="#e9eee7" />
                    </Pie>
                    <Tooltip formatter={(value) => [`${value}%`, 'Demo log']} contentStyle={{ border: '1px solid #e4ebe1', borderRadius: 10, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="adherence-center"><strong>92%</strong><span>sample logged</span></div>
              </div>
              <div className="routine-progress"><div className="progress-label"><span><i className="progress-dot taken" /> Logged</span><strong>92%</strong></div><div className="progress-track"><span /></div></div>
              <div className="example-reminders">
                <div className="reminders-title"><span>Example reminders</span><span>DEMO</span></div>
                <div className="reminder-row"><span className="reminder-pill"><Pill size={13} /></span><span><strong>Example routine A</strong><small>Morning · sample only</small></span><time>9:00</time></div>
                <div className="reminder-row"><span className="reminder-pill evening"><Pill size={13} /></span><span><strong>Example routine B</strong><small>Evening · sample only</small></span><time>8:00</time></div>
              </div>
            </>
          ) : (
            <div className="routine-empty"><div className="empty-chart-icon"><Pill size={21} /></div><strong>No medication records</strong><span>Your routine summary will appear when medication tracking is available.</span><Link to="/medications">Medication area <ArrowRight size={13} /></Link></div>
          )}
        </article>
      </section>

      <section className="dashboard-footer-panel">
        <div className="footer-panel-mark"><HeartPulse size={19} /></div>
        <div><strong>Use this dashboard as a guide to your own routine</strong><p>Demo values are for preview only. Medication interactions and health questions need context from reliable sources and a healthcare professional.</p></div>
        <span className="footer-check"><Check size={15} /> Clear context</span>
      </section>
    </>
  )
}
