
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  Activity,
  AlertTriangle,
  Shield,
  ShieldCheck,
  Search,
  RefreshCw,
  Download,
  Eye,
  CheckCircle,
  Clock,
  XCircle,
  Server,
  X,
  LockKeyhole
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

const API = "http://localhost:5000/api";

const severityColors = {
  LOW: "#34d399",
  MEDIUM: "#fbbf24",
  HIGH: "#fb923c",
  CRITICAL: "#f87171"
};

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleString();
}

function SeverityBadge({ value }) {
  return (
    <span className={`pill severity-${String(value || "LOW").toLowerCase()}`}>
      {value || "LOW"}
    </span>
  );
}

function StatusBadge({ value }) {
  return (
    <span className={`pill status-${String(value || "").toLowerCase()}`}>
      {value || "—"}
    </span>
  );
}

function EmptyState({ message }) {
  return (
    <div className="empty">
      <LockKeyhole size={22} />
      <span>{message}</span>
    </div>
  );
}

function StatCard({ icon, label, value, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        {icon}
      </div>

      <div>
        <p>{label}</p>
        <strong>{Number(value || 0).toLocaleString()}</strong>
      </div>
    </div>
  );
}

function App() {
  // Dashboard data
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [alerts, setAlerts] = useState([]);

  // Investigation
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [investigationEvents, setInvestigationEvents] = useState([]);
  const [alertStatus, setAlertStatus] = useState("OPEN");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSeverity, setSelectedSeverity] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");

  // UI
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const navigateTo = (sectionId) => {
  document.getElementById(sectionId)?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
};
  // Fetch dashboard data
  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [statsResponse, eventsResponse, alertsResponse] =
        await Promise.all([
          axios.get(`${API}/security-events/stats`),

          axios.get(`${API}/security-events`, {
            params: {
              search: searchTerm,
              severity: selectedSeverity,
              status: selectedStatus
            }
          }),

          axios.get(`${API}/security-events/alerts`)
        ]);

      setStats(statsResponse.data);
      setEvents(eventsResponse.data.events || []);
      setAlerts(alertsResponse.data.alerts || []);

    } catch (err) {
      console.error("Dashboard error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load dashboard data. Check whether the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedSeverity, selectedStatus]);

  // Initial load and filter changes
  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Auto refresh every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      fetchDashboard();
    }, 30000);

    return () => clearInterval(timer);
  }, [fetchDashboard]);

  // Investigate an alert
  const investigateAlert = async (alert) => {
    setSelectedAlert(alert);
    setAlertStatus(alert.alert_status || "OPEN");
    setInvestigationEvents([]);
    setError("");

    try {
      const response = await axios.get(
        `${API}/security-events/alerts/${encodeURIComponent(
          alert.ip_address
        )}/${encodeURIComponent(alert.username)}/attempts`
      );

      setInvestigationEvents(response.data.events || []);

    } catch (err) {
      console.error("Investigation error:", err);
      setError("Could not load investigation history.");
    }
  };

  // Update alert status
  const updateAlertStatus = async (newStatus) => {
    if (!selectedAlert) return;

    try {
      await axios.patch(
        `${API}/security-events/alerts/${encodeURIComponent(
          selectedAlert.ip_address
        )}/${encodeURIComponent(selectedAlert.username)}/status`,
        {
          status: newStatus
        }
      );

      setAlertStatus(newStatus);

      setSelectedAlert((previous) => ({
        ...previous,
        alert_status: newStatus
      }));

      setNotice(`Alert successfully marked as ${newStatus}.`);

      await fetchDashboard();

    } catch (err) {
      console.error("Alert update error:", err);
      setError("Could not update alert status.");
    }
  };

  // Export events as CSV
  const exportEvents = async () => {
    try {
      const response = await axios.get(
        `${API}/security-events/export`,
        {
          responseType: "blob"
        }
      );

      const url = window.URL.createObjectURL(
        new Blob([response.data], {
          type: "text/csv"
        })
      );

      const link = document.createElement("a");

      link.href = url;
      link.download = "securewatch-events.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setNotice("Security events exported successfully.");

    } catch (err) {
      console.error("Export error:", err);
      setError("Could not export security events.");
    }
  };

  // Dashboard calculations
  const totals = stats?.totals || {};

  const severityData = (
    stats?.severityBreakdown || []
  ).map((item) => ({
    name: item.severity,
    value: Number(item.count)
  }));

  const activityData = stats?.dailyActivity || [];

  const activeAlerts = alerts.filter(
    (alert) => alert.alert_status !== "RESOLVED"
  ).length;

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="logo">
          <div className="brand-mark small">
            <Shield size={20} />
          </div>

          <span>
            Secure<strong>Watch</strong>
          </span>
        </div>

        
<button
  className="nav-item active"
  onClick={() => navigateTo("overview")}
>
  <Activity size={17} />
  Overview
</button>

<button
  className="nav-item"
  onClick={() => navigateTo("threats")}
>
  <AlertTriangle size={17} />
  Threat Alerts
  <span className="nav-count">{activeAlerts}</span>
</button>

<button
  className="nav-item"
  onClick={() => navigateTo("events")}
>
  <Server size={17} />
  Event Log
</button>

        <div className="sidebar-bottom">
          <div className="user-mini">
            <div className="avatar">A</div>

            <div>
              <b>Security Analyst</b>
              <small>Administrator</small>
            </div>
          </div>

          <div className="logout">
            <ShieldCheck size={16} />
            SecureWatch Monitoring
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* HEADER */}
        <header className="topbar">

          <div>
            <p className="eyebrow">
              SECURITY OPERATIONS / OVERVIEW
            </p>

            <h1>Security Dashboard</h1>

            <p className="muted">
              Monitor security events and investigate suspicious activity.
            </p>
          </div>

          <div className="top-actions">

            <span className="live-dot">
              ● SYSTEM ONLINE
            </span>

            <button
              className="icon-button"
              onClick={fetchDashboard}
              title="Refresh dashboard"
            >
              <RefreshCw size={17} />
            </button>

          </div>

        </header>

        {/* NOTIFICATIONS */}
        {error && (
          <div className="banner error-banner">
            {error}

            <button onClick={() => setError("")}>
              <X size={15} />
            </button>
          </div>
        )}

        {notice && (
          <div className="banner success-banner">
            {notice}

            <button onClick={() => setNotice("")}>
              <X size={15} />
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <section className="stat-grid" id="overview">

          <StatCard
            icon={<Activity />}
            label="Total Events"
            value={totals.totalEvents}
            tone="blue"
          />

          <StatCard
            icon={<XCircle />}
            label="Failed Events"
            value={totals.failedEvents}
            tone="red"
          />

          <StatCard
            icon={<ShieldCheck />}
            label="Successful Events"
            value={totals.successfulEvents}
            tone="green"
          />

          <StatCard
            icon={<AlertTriangle />}
            label="Active Alerts"
            value={totals.activeAlerts ?? activeAlerts}
            tone="amber"
          />

        </section>

        {/* CHARTS */}
        <section className="dashboard-grid">

          {/* ACTIVITY CHART */}
          <div className="panel chart-panel">

            <div className="panel-heading">
              <div>
                <h2>Event Activity</h2>

                <p className="muted">
                  Security events over the last 7 days
                </p>
              </div>

              <span className="subtle-tag">
                DAILY
              </span>
            </div>

            <div className="chart-area">

              <ResponsiveContainer width="100%" height="100%">

                <AreaChart data={activityData}>

                  <defs>
                    <linearGradient
                      id="eventFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#38bdf8"
                        stopOpacity={0.3}
                      />

                      <stop
                        offset="95%"
                        stopColor="#38bdf8"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#202b3d"
                    strokeDasharray="3 3"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="day"
                    tick={{ fill: "#8794a8", fontSize: 11 }}
                    tickFormatter={(value) => value.slice(5)}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#8794a8", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#111b2b",
                      border: "1px solid #29364a",
                      borderRadius: 10,
                      color: "#e7edf7"
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="total"
                    name="Total Events"
                    stroke="#38bdf8"
                    strokeWidth={2}
                    fill="url(#eventFill)"
                  />

                </AreaChart>

              </ResponsiveContainer>

            </div>

          </div>

          {/* SEVERITY CHART */}
          <div className="panel severity-panel">

            <div className="panel-heading">
              <div>
                <h2>Severity Distribution</h2>

                <p className="muted">
                  Event severity breakdown
                </p>
              </div>
            </div>

            {severityData.length > 0 ? (

              <>
                <div className="donut-wrap">

                  <ResponsiveContainer width="100%" height="100%">

                    <PieChart>

                      <Pie
                        data={severityData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={83}
                        paddingAngle={4}
                      >

                        {severityData.map((item) => (
                          <Cell
                            key={item.name}
                            fill={
                              severityColors[item.name] || "#64748b"
                            }
                          />
                        ))}

                      </Pie>

                      <Tooltip />

                    </PieChart>

                  </ResponsiveContainer>

                </div>

                <div className="legend">

                  {severityData.map((item) => (
                    <span key={item.name}>

                      <i
                        style={{
                          background: severityColors[item.name]
                        }}
                      />

                      {item.name}

                      <b>{item.value}</b>

                    </span>
                  ))}

                </div>
              </>

            ) : (

              <EmptyState message="No severity data available yet." />

            )}

          </div>

        </section>

        {/* THREAT ALERTS */}
        <section className="panel alerts-panel" id="threats">

          <div className="panel-heading">

            <div>
              <h2>Threat Alerts</h2>

              <p className="muted">
                Suspicious failed-login groups detected in the last 24 hours
              </p>
            </div>

            <span className="subtle-tag">
              {alerts.length} ALERTS
            </span>

          </div>

          {alerts.length > 0 ? (

            <div className="table-scroll">

              <table>

                <thead>
                  <tr>
                    <th>IP ADDRESS</th>
                    <th>USERNAME</th>
                    <th>FAILED ATTEMPTS</th>
                    <th>LAST DETECTED</th>
                    <th>SEVERITY</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>

                <tbody>

                  {alerts.map((alert) => (

                    <tr key={`${alert.ip_address}-${alert.username}`}>

                      <td className="mono">
                        {alert.ip_address}
                      </td>

                      <td>{alert.username}</td>

                      <td>{alert.failed_attempts}</td>

                      <td>{formatDate(alert.last_attempt)}</td>

                      <td>
                        <SeverityBadge value={alert.severity} />
                      </td>

                      <td>
                        <StatusBadge value={alert.alert_status} />
                      </td>

                      <td>
                        <button
                          className="text-button"
                          onClick={() => investigateAlert(alert)}
                        >
                          <Eye size={15} />
                          Investigate
                        </button>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          ) : (

            <EmptyState message="No threat alerts found. Submit repeated failed login events to test detection." />

          )}

        </section>

        {/* INVESTIGATION PANEL */}
        {selectedAlert && (

          <section className="panel investigation">

            <div className="panel-heading">

              <div>

                <p className="eyebrow">
                  INCIDENT INVESTIGATION
                </p>

                <h2>
                  {selectedAlert.ip_address}
                  {" / "}
                  {selectedAlert.username}
                </h2>

                <p className="muted">
                  Failed login investigation timeline
                </p>

              </div>

              <button
                className="icon-button"
                onClick={() => setSelectedAlert(null)}
                title="Close investigation"
              >
                <X size={18} />
              </button>

            </div>

            {/* INVESTIGATION SUMMARY */}
            <div className="investigation-summary">

              <div>
                <small>Failed Attempts</small>
                <b>{investigationEvents.length}</b>
              </div>

              <div>
                <small>Severity</small>
                <SeverityBadge value={selectedAlert.severity} />
              </div>

              <div>
                <small>Alert Status</small>
                <StatusBadge value={alertStatus} />
              </div>

              <div>
                <small>Last Detected</small>
                <b className="small-value">
                  {formatDate(selectedAlert.last_attempt)}
                </b>
              </div>

            </div>

            {/* ALERT ACTIONS */}
            <div className="action-row">

              <button
                className="secondary"
                onClick={() => updateAlertStatus("ACKNOWLEDGED")}
                disabled={alertStatus === "ACKNOWLEDGED"}
              >
                <CheckCircle size={15} />
                Acknowledge
              </button>

              <button
                className="primary"
                onClick={() => updateAlertStatus("RESOLVED")}
                disabled={alertStatus === "RESOLVED"}
              >
                <ShieldCheck size={15} />
                Resolve Alert
              </button>

              <button
                className="secondary"
                onClick={() => updateAlertStatus("OPEN")}
                disabled={alertStatus === "OPEN"}
              >
                <Clock size={15} />
                Reopen
              </button>

            </div>

            {/* INVESTIGATION TIMELINE */}
            <h3>Failed Login Timeline</h3>

            {investigationEvents.length > 0 ? (

              <div className="table-scroll">

                <table>

                  <thead>
                    <tr>
                      <th>TIME</th>
                      <th>EVENT TYPE</th>
                      <th>IP ADDRESS</th>
                      <th>USERNAME</th>
                      <th>STATUS</th>
                      <th>SEVERITY</th>
                      <th>DESCRIPTION</th>
                    </tr>
                  </thead>

                  <tbody>

                    {investigationEvents.map((event) => (

                      <tr key={event.id}>

                        <td>{formatDate(event.created_at)}</td>

                        <td>{event.event_type}</td>

                        <td className="mono">
                          {event.ip_address}
                        </td>

                        <td>{event.username}</td>

                        <td>
                          <StatusBadge value={event.status} />
                        </td>

                        <td>
                          <SeverityBadge value={event.severity} />
                        </td>

                        <td>
                          {event.description || "—"}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            ) : (

              <EmptyState message="No failed login attempts found." />

            )}

          </section>

        )}

        {/* RECENT EVENTS */}
        <section className="panel events-panel" id="events">

          <div className="panel-heading">

            <div>
              <h2>Recent Security Events</h2>

              <p className="muted">
                Latest events matching your filters
              </p>
            </div>

            <button
              className="secondary"
              onClick={exportEvents}
            >
              <Download size={15} />
              Export CSV
            </button>

          </div>

          {/* FILTERS */}
          <div className="filters">

            <div className="search-box">

              <Search size={16} />

              <input
                type="text"
                placeholder="Search IP, username or event..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

            </div>

            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
            >
              <option value="ALL">All Severities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="ALL">All Statuses</option>
              <option value="SUCCESS">Success</option>
              <option value="FAILED">Failed</option>
              <option value="BLOCKED">Blocked</option>
            </select>

            <button
              className="icon-button"
              onClick={fetchDashboard}
              title="Apply filters"
            >
              <RefreshCw size={16} />
            </button>

          </div>

          {/* EVENTS TABLE */}
          {events.length > 0 ? (

            <div className="table-scroll">

              <table>

                <thead>
                  <tr>
                    <th>TIME</th>
                    <th>EVENT TYPE</th>
                    <th>USERNAME</th>
                    <th>IP ADDRESS</th>
                    <th>STATUS</th>
                    <th>SEVERITY</th>
                    <th>DESCRIPTION</th>
                  </tr>
                </thead>

                <tbody>

                  {events.map((event) => (

                    <tr key={event.id}>

                      <td>{formatDate(event.created_at)}</td>

                      <td>{event.event_type}</td>

                      <td>{event.username}</td>

                      <td className="mono">
                        {event.ip_address}
                      </td>

                      <td>
                        <StatusBadge value={event.status} />
                      </td>

                      <td>
                        <SeverityBadge value={event.severity} />
                      </td>

                      <td>
                        {event.description || "—"}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          ) : (

            <EmptyState
              message={
                loading
                  ? "Loading security events..."
                  : "No events match your filters."
              }
            />

          )}

        </section>

        {/* FOOTER */}
        <footer>
          SecureWatch | Cybersecurity Monitoring Platform
          <br />
          Demo event monitoring application
          | Automatic refresh every 30 seconds
        </footer>

      </main>

    </div>
  );
}

export default App;
