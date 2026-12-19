import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart,
  Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Link, useNavigate } from "react-router-dom";
import { getStats, listIncidents } from "../api/incidentApi";
import IncidentTable from "../components/IncidentTable";
import StatCard from "../components/StatCard";
import { formatDuration, getErrorMessage } from "../utils/format";

const COLORS = ["#9a8be8", "#76c7b1", "#f3bd76", "#ef91a5", "#85aee8"];
const count = (rows, key) => (rows || []).find((row) => row._id === key)?.count || 0;
const chartAnimation = { animationDuration: 850, animationEasing: "ease-out" };

function ChartPanel({ title, children, hint = "Select a chart item to explore incidents" }) {
  return (
    <section className="panel chart-panel">
      <div className="panel-heading">
        <div><h2>{title}</h2><p className="chart-hint">{hint}</p></div>
        <span className="chart-arrow" aria-hidden="true">↗</span>
      </div>
      {children}
    </section>
  );
}

function ChartEmpty({ rows }) {
  return rows?.length ? null : <div className="chart-empty">No data available yet</div>;
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const requestInFlight = useRef(false);
  const navigate = useNavigate();

  const refresh = useCallback(async (initial = false) => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    if (initial) setLoading(true);
    else setRefreshing(true);

    try {
      const [nextStats, recentResult] = await Promise.all([
        getStats(),
        listIncidents({ page: 1, limit: 5, sort: "newest" }),
      ]);
      setStats(nextStats);
      setRecent(recentResult.data);
      setUpdatedAt(new Date());
      setError("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      requestInFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refresh(true);
    const timer = window.setInterval(() => refresh(false), 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  function openFilteredIncidents(field, value) {
    const params = new URLSearchParams({ [field]: value });
    navigate(`/incidents?${params.toString()}`);
  }

  if (loading && !stats) return <p className="state-message">Loading your operations overview…</p>;
  if (!stats) {
    return (
      <div className="dashboard-error">
        <div className="alert alert-error">{error || "Dashboard data is unavailable."}</div>
        <button className="button button-primary" onClick={() => refresh(true)}>Try again</button>
      </div>
    );
  }

  return (
    <div className="page-stack dashboard-page">
      <div className="page-heading dashboard-heading">
        <div>
          <p className="eyebrow">YOUR OPERATIONS AT A GLANCE</p>
          <h1>Incident dashboard</h1>
          <p className="muted">Spot patterns early, then jump straight to the incidents that need attention.</p>
        </div>
        <div className="dashboard-tools">
          <div className="live-status"><span className="live-pulse" /> LIVE <span className="live-separator">·</span> refreshes every 15s</div>
          <button className="button button-refresh" onClick={() => refresh(false)} disabled={refreshing}>
            <span className={refreshing ? "refresh-icon spinning" : "refresh-icon"}>↻</span>
            {refreshing ? "Updating" : "Refresh"}
          </button>
          <Link className="button button-primary" to="/incidents/new">＋ New incident</Link>
        </div>
      </div>

      <div className="dashboard-meta">
        <span>{updatedAt ? `Last updated ${updatedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" })}` : "Waiting for first update"}</span>
        <span className="meta-divider">·</span>
        <span>{stats.total} incidents tracked</span>
        {error && <span className="refresh-warning" role="status">Live refresh failed: {error}</span>}
      </div>

      <div className="stat-grid">
        <Link className="stat-link" to="/incidents?status=open" aria-label="View open incidents">
          <StatCard label="Open incidents" value={count(stats.byStatus, "open")} detail="Tap to see the response queue" accent="blue" />
        </Link>
        <Link className="stat-link" to="/incidents?severity=critical" aria-label="View critical incidents">
          <StatCard label="Critical incidents" value={count(stats.bySeverity, "critical")} detail="Tap to review critical impact" accent="red" />
        </Link>
        <Link className="stat-link" to="/incidents?status=resolved" aria-label="View resolved incidents">
          <StatCard label="Mean time to resolve" value={formatDuration(stats.mttrMinutes)} detail="Tap to inspect resolved work" accent="green" />
        </Link>
        <Link className="stat-link" to="/incidents?status=resolved" aria-label="View recently resolved incidents">
          <StatCard label="Resolved this week" value={stats.resolvedThisWeek || 0} detail="Tap to see recent recoveries" accent="purple" />
        </Link>
      </div>

      <div className="chart-grid">
        <ChartPanel title="Incidents by severity">
          <div className="chart-wrap">
            <ChartEmpty rows={stats.bySeverity} />
            {!!stats.bySeverity?.length && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={stats.bySeverity} dataKey="count" nameKey="_id" outerRadius={95} innerRadius={55} paddingAngle={4} {...chartAnimation}>
                    {stats.bySeverity.map((row, index) => (
                      <Cell
                        key={row._id}
                        fill={COLORS[index % COLORS.length]}
                        className="chart-clickable"
                        onClick={() => openFilteredIncidents("severity", row._id)}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartPanel>
        <ChartPanel title="Incidents by environment">
          <div className="chart-wrap">
            <ChartEmpty rows={stats.byEnvironment} />
            {!!stats.byEnvironment?.length && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byEnvironment} {...chartAnimation}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="_id" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#85aee8" radius={[8, 8, 0, 0]} onClick={(row) => openFilteredIncidents("environment", row._id)} className="chart-clickable" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartPanel>
        <ChartPanel title="Incidents by service">
          <div className="chart-wrap">
            <ChartEmpty rows={stats.byService} />
            {!!stats.byService?.length && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byService} layout="vertical" {...chartAnimation}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="_id" width={115} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#76c7b1" radius={[0, 8, 8, 0]} onClick={(row) => openFilteredIncidents("service", row._id)} className="chart-clickable" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartPanel>
        <ChartPanel title="Incidents by cloud provider">
          <div className="chart-wrap">
            <ChartEmpty rows={stats.byCloudProvider} />
            {!!stats.byCloudProvider?.length && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byCloudProvider} {...chartAnimation}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="_id" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#f3bd76" radius={[8, 8, 0, 0]} onClick={(row) => openFilteredIncidents("cloudProvider", row._id)} className="chart-clickable" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartPanel>
        <ChartPanel title="Incident activity" hint="Daily incident trend · last 14 days">
          <div className="chart-wrap">
            <ChartEmpty rows={stats.incidentsPerDay} />
            {!!stats.incidentsPerDay?.length && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.incidentsPerDay} {...chartAnimation}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(value) => value.slice(5)} minTickGap={18} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#a894e8" strokeWidth={3} dot={{ r: 3, fill: "#a894e8" }} activeDot={{ r: 7 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </ChartPanel>
      </div>

      <section className="panel recent-panel">
        <div className="panel-heading">
          <div><h2>Latest incidents</h2><p className="chart-hint">A live snapshot of the newest reports</p></div>
          <Link className="text-link" to="/incidents">View all incidents →</Link>
        </div>
        <IncidentTable incidents={recent} />
      </section>
    </div>
  );
}
