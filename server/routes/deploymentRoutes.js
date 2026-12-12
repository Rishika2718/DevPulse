const express = require('express');
const {
  createDeployment,
  getDeployments,
  updateDeploymentStatus,
  deleteDeployment,
  getDashboardStats,
} = require('../controllers/deploymentController');

const router = express.Router();

router.post('/', createDeployment);
router.get('/', getDeployments);
router.get('/stats', getDashboardStats); // must come before any /:id route
router.patch('/:id/status', updateDeploymentStatus);
router.delete('/:id', deleteDeployment);

module.exports = router;