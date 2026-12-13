import { useEffect, useState } from 'react';
import Banner from '../components/common/Banner';
import StatusBadge from '../components/common/StatusBadge';
import { fetchDeployments, getErrorMessage } from '../services/api';
import { formatDate } from '../utils/format';

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetchDeployments({ status: 'Degraded' }),
      fetchDeployments({ status: 'Rolled Back' }),
    ])
      .then(([degraded, rolledBack]) => {
        const all = [...degraded.data, ...rolledBack.data];
        all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setIncidents(all);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <h1 className="page-title">Incidents</h1>
      <p className="page-subtitle">Degraded and rolled-back deployments, newest first.</p>
      <Banner type="error" message={error} />
      <section className="card">
        {loading ? (
          <div className="state-box">Loading incidents...</div>
        ) : incidents.length === 0 ? (
          <div className="state-box">No incidents recorded.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Service</th><th>Version</th><th>Env</th><th>Status</th>
                  <th>Explanation</th><th>Date</th><th>Deployed by</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((d) => (
                  <tr key={d._id}>
                    <td>{d.serviceName}</td>
                    <td>{d.version}</td>
                    <td>{d.environment}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>{d.notes || '-'}</td>
                    <td>{formatDate(d.createdAt)}</td>
                    <td>{d.deployedBy}</td>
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
