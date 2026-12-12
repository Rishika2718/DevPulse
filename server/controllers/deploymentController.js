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

module.exports = { createDeployment, getDeployments };