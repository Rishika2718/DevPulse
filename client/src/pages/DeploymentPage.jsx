import { useCallback, useEffect, useState } from 'react';
import DeploymentForm from '../components/deployments/DeploymentForm';
import StatusBadge from '../components/common/StatusBadge';
import Banner from '../components/common/Banner';
import { formatDate } from '../utils/format';
import {
  fetchDeployments,
  createDeployment,
  updateDeploymentStatus,
  deleteDeployment,
  getErrorMessage,
} from '../services/api';

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({ search: '', environment: '', status: '' });
  const [editing, setEditing] = useState(null); // { id, status, notes }
  const [editError, setEditError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.environment) params.environment = filters.environment;
      if (filters.status) params.status = filters.status;
      const res = await fetchDeployments(params);
      setDeployments(res.data);
      setSummary(res.summary);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (data) => {
    setSubmitting(true);
    try {
      await createDeployment(data);
      setSuccess('Deployment logged.');
      setError('');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
      setSuccess('');
      throw err; // re-throw so the form keeps its data
    } finally {
      setSubmitting(false);
    }
  };

 const handleStatusSave = async () => {
  const needsNotes = editing.status === 'Degraded' || editing.status === 'Rolled Back';
  if (needsNotes && !editing.notes.trim()) {
    setEditError('Notes are required when status is Degraded or Rolled Back.');
    return;
  }
  try {
    await updateDeploymentStatus(editing.id, { status: editing.status, notes: editing.notes.trim() });
    setSuccess('Status updated.');
    setError('');
    setEditError('');
    setEditing(null);
    await load();
  } catch (err) {
    setEditError(getErrorMessage(err)); // backend errors also show inside the panel
  }
};
  const handleDelete = async (d) => {
    if (!window.confirm(`Delete ${d.serviceName} v${d.version} (${d.environment})? This cannot be undone.`)) return;
    try {
      await deleteDeployment(d._id);
      setSuccess('Deployment deleted.');
      setError('');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
      setSuccess('');
    }
  };

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  return (
    <>
      <h1 className="page-title">Deployments</h1>
      <p className="page-subtitle">Log releases, track health and review history.</p>

      <Banner type="error" message={error} />
      <Banner type="success" message={success} />

      <section className="card">
        <h2>Log a deployment</h2>
        <DeploymentForm onSubmit={handleCreate} submitting={submitting} />
      </section>

      <section className="card">
        <h2>Deployment history</h2>
        <div className="filters">
          <input
            type="search"
            placeholder="Search service or deployer..."
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
            aria-label="Search deployments"
          />
          <select value={filters.environment} onChange={(e) => setFilter('environment', e.target.value)} aria-label="Filter by environment">
            <option value="">All environments</option>
            <option value="dev">dev</option>
            <option value="staging">staging</option>
            <option value="prod">prod</option>
          </select>
          <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="Healthy">Healthy</option>
            <option value="Degraded">Degraded</option>
            <option value="Rolled Back">Rolled Back</option>
          </select>
        </div>

        {summary && (
          <p className="page-subtitle">
            {summary.total} shown · {summary.Healthy} healthy · {summary.Degraded} degraded · {summary['Rolled Back']} rolled back
          </p>
        )}

        {loading ? (
          <div className="state-box">Loading deployments...</div>
        ) : deployments.length === 0 ? (
          <div className="state-box">No deployments found.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Service</th><th>Version</th><th>Env</th><th>Status</th>
                  <th>Deployed by</th><th>Time</th><th>Notes</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {deployments.map((d) => (
                  <tr key={d._id}>
                    <td>{d.serviceName}</td>
                    <td>{d.version}</td>
                    <td>{d.environment}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>{d.deployedBy}</td>
                    <td>{formatDate(d.createdAt)}</td>
                    <td>{d.notes || '-'}</td>
                    <td>
                      <button className="btn btn-secondary btn-small" onClick={() => { setEditError(''); setEditing({ id: d._id, status: d.status, notes: '' }); }}>Update</button>{' '}
                      <button className="btn btn-danger btn-small" onClick={() => handleDelete(d)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <section className="card">
          <h2>Update status</h2>
          <Banner type="error" message={editError} />
          <div className="deployment-form">
            <div className="form-field">
              <label htmlFor="edit-status">New status</label>
              <select id="edit-status" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                <option>Healthy</option>
                <option>Degraded</option>
                <option>Rolled Back</option>
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="edit-notes">Notes</label>
              <textarea id="edit-notes" rows={3} value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
              <small className="hint">Required for Degraded and Rolled Back.</small>
            </div>
            <div>
              <button className="btn" onClick={handleStatusSave}>Save</button>{' '}
              <button className="btn btn-secondary" onClick={() => { setEditing(null); setEditError(''); }}>Cancel</button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}