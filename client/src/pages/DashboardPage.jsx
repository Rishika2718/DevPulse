import { useEffect, useState } from 'react';
import Banner from '../components/common/Banner';
import StatusBadge from '../components/common/StatusBadge';
import { fetchStats, getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';

const STATUSES = [
  { key: 'Healthy', cls: 'healthy' },
  { key: 'Degraded', cls: 'degraded' },
  { key: 'Rolled Back', cls: 'rolledback' },
];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="state-box">Loading dashboard...</div>;
  if (error) return <Banner type="error" message={error} />;

  const total = stats.totalDeployments;

  return (
    <>
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Current health is based on the latest deployment of each service in each environment.</p>

      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-label">Total Deployments</div>
          <div className="metric-value">{stats.totalDeployments}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Production Releases</div>
          <div className="metric-value">{stats.productionReleases}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Active Degraded Services</div>
          <div className="metric-value amber">{stats.degradedServices}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total Rollbacks</div>
          <div className="metric-value red">{stats.totalRollbacks}</div>
        </div>
      </div>

      <div className="two-col">
        <section className="card">
          <h2>Environment health (latest per service)</h2>
          {Object.entries(stats.environmentHealth).map(([env, counts]) => (
            <div className="env-row" key={env}>
              <strong>{env}</strong>
              <div className="env-badges">
                {STATUSES.map(({ key }) => (
                  <span key={key}><StatusBadge status={key} /> {counts[key]}</span>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section className="card">
          <h2>Status distribution (all deployments)</h2>
          {STATUSES.map(({ key, cls }) => {
            const count = stats.statusDistribution[key];
            const pct = total ? (count / total) * 100 : 0;
            return (
              <div className="bar-row" key={key}>
                <span className="bar-label">{key}</span>
                <div className="bar-track"><div className={`bar-fill ${cls}`} style={{ width: `${pct}%` }} /></div>
                <span className="bar-count">{count}</span>
              </div>
            );
          })}
        </section>
      </div>

      <section className="card">
        <h2>Recent activity</h2>
        {stats.recentActivity.length === 0 ? (
          <div className="state-box">No deployments yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Service</th><th>Version</th><th>Env</th><th>Status</th><th>Deployed by</th><th>Time</th></tr>
              </thead>
              <tbody>
                {stats.recentActivity.map((d) => (
                  <tr key={d._id}>
                    <td>{d.serviceName}</td>
                    <td>{d.version}</td>
                    <td>{d.environment}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>{d.deployedBy}</td>
                    <td>{formatDate(d.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
