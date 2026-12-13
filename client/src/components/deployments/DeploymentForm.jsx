import { useState } from 'react';

const ENVIRONMENTS = ['dev', 'staging', 'prod'];
const STATUSES = ['Healthy', 'Degraded', 'Rolled Back'];

function requiredIfEmpty(value, label) {
  return (value || '').trim() ? null : `${label} is required`;
}

export default function DeploymentForm({ onSubmit, submitting }) {
  const [formData, setFormData] = useState({
    serviceName: '',
    version: '',
    environment: ENVIRONMENTS[0],
    status: STATUSES[0],
    deployedBy: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const validate = () => {
    const nextErrors = {};
    const { serviceName, version, deployedBy, status, notes } = formData;

    const serviceNameErr = requiredIfEmpty(serviceName, 'Service name');
    if (serviceNameErr) nextErrors.serviceName = serviceNameErr;

    const versionErr = requiredIfEmpty(version, 'Version');
    if (versionErr) nextErrors.version = versionErr;

    const deployedByErr = requiredIfEmpty(deployedBy, 'Deployed by');
    if (deployedByErr) nextErrors.deployedBy = deployedByErr;

    if ((status === 'Degraded' || status === 'Rolled Back') &&
        !(notes || '').trim()) {
      nextErrors.notes = 'Notes are required when status is Degraded or Rolled Back';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    const payload = {
      serviceName: formData.serviceName.trim(),
      version: formData.version.trim(),
      environment: formData.environment,
      status: formData.status,
      deployedBy: formData.deployedBy.trim(),
      notes: formData.notes.trim(),
    };

    try {
      await onSubmit(payload);
      setFormData({
        serviceName: '',
        version: '',
        environment: ENVIRONMENTS[0],
        status: STATUSES[0],
        deployedBy: '',
        notes: '',
      });
      setErrors({});
    } catch {
      // Submission error handling is left to the parent via onSubmit rejection
    }
  };

  return (
    <form className="deployment-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field">
        <label htmlFor="serviceName">Service name</label>
        <input
          id="serviceName"
          name="serviceName"
          type="text"
          value={formData.serviceName}
          onChange={(e) => handleChange('serviceName', e.target.value)}
          required
        />
        {errors.serviceName && <span className="error">{errors.serviceName}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="version">Version</label>
        <input
          id="version"
          name="version"
          type="text"
          value={formData.version}
          onChange={(e) => handleChange('version', e.target.value)}
          required
        />
        {errors.version && <span className="error">{errors.version}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="environment">Environment</label>
        <select
          id="environment"
          name="environment"
          value={formData.environment}
          onChange={(e) => handleChange('environment', e.target.value)}
        >
          {ENVIRONMENTS.map((env) => (
            <option key={env} value={env}>
              {env.charAt(0).toUpperCase() + env.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor="status">Status</label>
        <select
          id="status"
          name="status"
          value={formData.status}
          onChange={(e) => handleChange('status', e.target.value)}
        >
          {STATUSES.map((stat) => (
            <option key={stat} value={stat}>
              {stat}
            </option>
          ))}
        </select>
      </div>

      <div className="form-field">
        <label htmlFor="deployedBy">Deployed by</label>
        <input
          id="deployedBy"
          name="deployedBy"
          type="text"
          value={formData.deployedBy}
          onChange={(e) => handleChange('deployedBy', e.target.value)}
          required
        />
        {errors.deployedBy && <span className="error">{errors.deployedBy}</span>}
      </div>

      <div className="form-field">
        <label htmlFor="notes">Notes</label>
        <textarea
          id="notes"
          name="notes"
          value={formData.notes}
          onChange={(e) => handleChange('notes', e.target.value)}
          rows={4}
        />
        <small className="hint">Required for Degraded and Rolled Back.</small>
        {errors.notes && <span className="error">{errors.notes}</span>}
      </div>

      <button type="submit" className="submit-button" disabled={submitting}>
        {submitting ? 'Submitting...' : 'Log deployment'}
      </button>
    </form>
  );
}
