const CLASS_MAP = {
  Healthy: 'badge-healthy',
  Degraded: 'badge-degraded',
  'Rolled Back': 'badge-rolledback',
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${CLASS_MAP[status] || ''}`}>{status}</span>;
}