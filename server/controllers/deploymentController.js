const mongoose = require('mongoose');
const Deployment = require('../models/Deployment');

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function createDeployment(req, res, next) {
  const { serviceName, version, environment, status, deployedBy, notes } = req.body || {};
  const deployment = new Deployment({ serviceName, version, environment, status, deployedBy, notes });
  await deployment.save();
  res.status(201).json(deployment);
}
async function getDeployments(req, res, next) {
  const { search, environment, status } = req.query;
  const filter = {};
  if (search) {
    const safe = escapeRegExp(search);
    const regex = new RegExp(safe, 'i');
    filter.$or = [{ serviceName: regex }, { deployedBy: regex }];
  }
  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  const data = await Deployment.find(filter).sort({ createdAt: -1 }).lean();
  const summary = { total: data.length, Healthy: 0, Degraded: 0, 'Rolled Back': 0 };
  for (const d of data) {
    if (summary.hasOwnProperty(d.status)) summary[d.status]++;
  }
  res.json({ summary, data });
}
// PATCH /api/deployments/:id/status
async function updateDeploymentStatus(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid deployment ID' });
  }
  const { status, notes } = req.body || {};
  if (status === undefined) {
    return res.status(400).json({ message: 'status is required' });
  }
  if ((status === 'Degraded' || status === 'Rolled Back') && !(notes && notes.trim())) {
    return res.status(400).json({ message: 'Notes are required when status is Degraded or Rolled Back' });
  }
  const deployment = await Deployment.findById(id);
  if (!deployment) {
    return res.status(404).json({ message: 'Deployment not found' });
  }

  deployment.status = status;
  if (notes !== undefined) deployment.notes = notes; // don't wipe notes on a status-only update
  await deployment.save(); // runs the schema's notes rule

  res.status(200).json(deployment);
}

// DELETE /api/deployments/:id
async function deleteDeployment(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: 'Invalid deployment ID' });
  }
  const deleted = await Deployment.findByIdAndDelete(id);
  if (!deleted) {
    return res.status(404).json({ message: 'Deployment not found' });
  }
  res.status(200).json({ message: 'Deployment deleted successfully' });
}

// GET /api/deployments/stats
async function getDashboardStats(req, res) {
  const STATUSES = ['Healthy', 'Degraded', 'Rolled Back'];
  const ENVS = ['dev', 'staging', 'prod'];

  const [totalDeployments, productionReleases, totalRollbacks, latestCounts, distCounts, recentActivity] =
    await Promise.all([
      Deployment.countDocuments(),
      Deployment.countDocuments({ environment: 'prod' }),
      Deployment.countDocuments({ status: 'Rolled Back' }),
      // Latest deployment per (service, environment), then count by environment + status
      Deployment.aggregate([
        { $sort: { createdAt: -1, _id: -1 } },
        {
          $group: {
            _id: { serviceName: '$serviceName', environment: '$environment' },
            status: { $first: '$status' },
          },
        },
        { $group: { _id: { environment: '$_id.environment', status: '$status' }, count: { $sum: 1 } } },
      ]),
      Deployment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Deployment.find().sort({ createdAt: -1 }).limit(5).lean(),
    ]);

  const environmentHealth = {};
  ENVS.forEach((env) => {
    environmentHealth[env] = { Healthy: 0, Degraded: 0, 'Rolled Back': 0 };
  });
  latestCounts.forEach(({ _id, count }) => {
    environmentHealth[_id.environment][_id.status] = count;
  });

  const degradedServices = ENVS.reduce((sum, env) => sum + environmentHealth[env].Degraded, 0);

  const statusDistribution = { Healthy: 0, Degraded: 0, 'Rolled Back': 0 };
  distCounts.forEach(({ _id, count }) => {
    statusDistribution[_id] = count;
  });

  res.status(200).json({
    totalDeployments,
    productionReleases,
    degradedServices,
    totalRollbacks,
    environmentHealth,
    recentActivity,
    statusDistribution,
  });
}
module.exports = {
  createDeployment,
  getDeployments,
  updateDeploymentStatus,
  deleteDeployment,
  getDashboardStats,
};