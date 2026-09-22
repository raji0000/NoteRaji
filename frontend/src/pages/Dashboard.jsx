import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { apiErrorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

/* Chart constants — the accent doubles as categorical slot 1. Each mode
   has its OWN validated step rather than one hex flipped between them:
   both were run through the CVD/contrast checks against the surface they
   actually render on (#ffffff light, #212120 dark). Every chart here
   plots a SINGLE series, so one hue is correct (a value-ramp across
   nominal categories would double-encode length as colour) and no
   legend is needed — each card title names what is plotted. */
const CHART = {
  light: { series: '#2a78d6', grid: '#ededeb', axis: '#9b9a97', label: '#787774', surface: '#ffffff' },
  dark: { series: '#3987e5', grid: '#2c2c2a', axis: '#7d7c77', label: '#a5a49e', surface: '#212120' },
};

function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[5px] border border-line bg-surface px-2.5 py-1.5 text-xs shadow-md">
      <p className="font-medium text-ink">{label}</p>
      <p className="text-ink-2">
        <span className="tabular font-semibold text-ink">{payload[0].value}</span> {unit}
      </p>
    </div>
  );
}

function Card({ title, subtitle, children, action }) {
  return (
    <section className="card-pad">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Empty({ children }) {
  return <p className="py-8 text-center text-sm text-ink-3">{children}</p>;
}

// Stat tile: label + value. The form for a headline number is a tile,
// never a one-bar bar chart.
function Stat({ label, value, to, accent }) {
  const body = (
    <>
      <p
        className={`stat-value text-2xl font-semibold ${accent ? 'text-accent' : 'text-ink'}`}
      >
        {value}
      </p>
      <p className="mt-0.5 text-xs text-ink-2">{label}</p>
    </>
  );
  return to ? (
    <Link to={to} className="card p-4 transition-colors hover:bg-plane">
      {body}
    </Link>
  ) : (
    <div className="card p-4">{body}</div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const c = isDark ? CHART.dark : CHART.light;
  const axisTick = { fontSize: 11, fill: c.axis, fontVariantNumeric: 'tabular-nums' };
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api
      .get('/analytics')
      .then((res) => alive && setData(res.data))
      .catch((err) => alive && setError(apiErrorMessage(err, 'Could not load your dashboard.')));
    return () => {
      alive = false;
    };
  }, []);

  const firstName = (user?.name || '').split(' ')[0];

  const header = (
    <header className="mb-8">
      <h1 className="page-title">
        {new Date().getHours() < 12
          ? 'Good morning'
          : new Date().getHours() < 18
            ? 'Good afternoon'
            : 'Good evening'}
        {firstName ? `, ${firstName}` : ''}
      </h1>
      <p className="mt-1 muted">Everything you know, at a glance.</p>
    </header>
  );

  if (error) {
    return (
      <>
        {header}
        <p className="alert-error">{error}</p>
      </>
    );
  }

  if (!data) {
    return (
      <>
        {header}
        <p className="muted">Loading your dashboard…</p>
      </>
    );
  }

  const t = data.totals || {};
  const byFolder = (data.notes_by_folder || []).map((f) => ({ name: f.name, count: f.count }));
  const tags = (data.most_used_tags || []).map((x) => ({ name: `#${x.name}`, count: x.count }));
  const overTime = data.notes_over_time || [];
  const activity = data.recent_activity || [];
  const searches = data.recent_searches || [];

  return (
    <>
      {header}

      {/* Hero figure — exactly one per view */}
      <section className="card-pad mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-3 uppercase">Total notes</p>
          <p className="stat-value mt-1 text-5xl font-bold tracking-[-0.03em] text-ink">
            {t.notes ?? 0}
          </p>
          <p className="mt-1 text-sm text-ink-2">
            across {t.folders ?? 0} {t.folders === 1 ? 'folder' : 'folders'} and {t.tags ?? 0}{' '}
            {t.tags === 1 ? 'tag' : 'tags'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/notes/new" className="btn-primary">
            + New note
          </Link>
          <Link to="/search" className="btn-secondary">
            ⌕ Smart search
          </Link>
        </div>
      </section>

      {/* KPI row */}
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Favorites" value={t.favorites ?? 0} to="/favorites" />
        <Stat label="Archived" value={t.archived ?? 0} to="/archive" />
        <Stat label="Folders" value={t.folders ?? 0} to="/folders" />
        <Stat label="Tags" value={t.tags ?? 0} to="/tags" />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Notes created over time" subtitle="Daily count">
          {overTime.length === 0 ? (
            <Empty>No notes yet — create your first one.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={overTime} margin={{ top: 8, right: 16, bottom: 4, left: -18 }}>
                <CartesianGrid stroke={c.grid} vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={axisTick}
                  tickLine={false}
                  axisLine={{ stroke: c.grid }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={axisTick}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <Tooltip content={<ChartTooltip unit="notes" />} cursor={{ stroke: c.grid }} />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke={c.series}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  /* >=8px markers, each with a 2px surface ring */
                  dot={{ r: 4, fill: c.series, stroke: c.surface, strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: c.series, stroke: c.surface, strokeWidth: 2 }}
                  animationDuration={600}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Was a pie chart. With only a couple of folders a 2-slice pie is
            an anti-pattern, and bars compare magnitude far more precisely. */}
        <Card title="Notes by folder" subtitle="Where your notes live">
          {byFolder.length === 0 ? (
            <Empty>No folders yet.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={byFolder}
                layout="vertical"
                margin={{ top: 4, right: 28, bottom: 4, left: 8 }}
                barCategoryGap={10}
              >
                <CartesianGrid stroke={c.grid} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={axisTick}
                  tickLine={false}
                  axisLine={{ stroke: c.grid }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ ...axisTick, fill: c.label }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<ChartTooltip unit="notes" />}
                  cursor={{ fill: 'var(--color-hover)' }}
                />
                <Bar
                  dataKey="count"
                  fill={c.series}
                  animationDuration={600}
                  maxBarSize={24}
                  radius={[0, 4, 4, 0]}
                  label={{ position: 'right', fontSize: 11, fill: c.label }}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Most used tags" subtitle="Your recurring themes">
          {tags.length === 0 ? (
            <Empty>No tags yet.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={tags}
                layout="vertical"
                margin={{ top: 4, right: 28, bottom: 4, left: 8 }}
                barCategoryGap={10}
              >
                <CartesianGrid stroke={c.grid} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={axisTick}
                  tickLine={false}
                  axisLine={{ stroke: c.grid }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ ...axisTick, fill: c.label }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<ChartTooltip unit="notes" />}
                  cursor={{ fill: 'var(--color-hover)' }}
                />
                <Bar
                  dataKey="count"
                  fill={c.series}
                  animationDuration={600}
                  maxBarSize={24}
                  radius={[0, 4, 4, 0]}
                  label={{ position: 'right', fontSize: 11, fill: c.label }}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* Numbers, not a chart — these are three headline values. */}
        <Card title="Knowledge signals" subtitle="What the TF-IDF engine found">
          <dl className="divide-y divide-line">
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-sm text-ink-2">Similar note pairs cached</dt>
              <dd className="stat-value text-lg font-semibold text-ink">
                {data.similar_pairs ?? 0}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="flex items-center gap-1.5 text-sm text-ink-2">
                {/* Status colour ships with an icon + label, never alone */}
                <span aria-hidden="true" className="text-warn">
                  ⚠
                </span>
                Possible duplicates (≥75%)
              </dt>
              <dd className="stat-value text-lg font-semibold text-ink">
                {data.duplicate_pairs ?? 0}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-sm text-ink-2">Searches logged</dt>
              <dd className="stat-value text-lg font-semibold text-ink">{searches.length}</dd>
            </div>
          </dl>

          {searches.length > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="mb-2 text-xs text-ink-3">Recent searches</p>
              <div className="flex flex-wrap gap-1.5">
                {searches.slice(0, 8).map((s, i) => (
                  <Link
                    key={i}
                    to={`/search?q=${encodeURIComponent(s.query)}`}
                    className="chip-neutral hover:bg-line"
                  >
                    {s.query}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4">
        <Card title="Recent activity" subtitle="Your latest changes">
          {activity.length === 0 ? (
            <Empty>Nothing yet.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {activity.slice(0, 10).map((a, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate text-ink">
                    {a.action.replaceAll('_', ' ')}
                    {a.note_id && (
                      <Link
                        to={`/notes/${a.note_id}`}
                        className="ml-1.5 text-ink-3 hover:text-accent"
                      >
                        note #{a.note_id}
                      </Link>
                    )}
                  </span>
                  <time className="shrink-0 text-xs text-ink-3">
                    {new Date(a.created_at).toLocaleString()}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
