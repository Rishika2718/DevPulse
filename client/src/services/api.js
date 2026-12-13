import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Turn any axios error into a readable message for the UI
export const getErrorMessage = (error) => {
  if (error.response) {
    const { message, errors } = error.response.data || {};
    if (errors && errors.length) return errors.join(' ');
    return message || 'Something went wrong';
  }
  if (error.request) return 'Cannot reach the server. Is the API running?';
  return error.message;
};

export const fetchDeployments = (params = {}) =>
  api.get('/deployments', { params }).then((res) => res.data);

export const createDeployment = (data) =>
  api.post('/deployments', data).then((res) => res.data);

export const updateDeploymentStatus = (id, data) =>
  api.patch(`/deployments/${id}/status`, data).then((res) => res.data);

export const deleteDeployment = (id) =>
  api.delete(`/deployments/${id}`).then((res) => res.data);

export const fetchStats = () =>
  api.get('/deployments/stats').then((res) => res.data);