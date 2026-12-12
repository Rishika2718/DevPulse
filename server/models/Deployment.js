const mongoose = require('mongoose');

const deploymentSchema = new mongoose.Schema(
  {
    serviceName: { type: String, required: true, trim: true },
    version: { type: String, required: true, trim: true },
    environment: {
      type: String,
      enum: ['dev', 'staging', 'prod'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Healthy', 'Degraded', 'Rolled Back'],
      required: true,
    },
    deployedBy: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

// Notes are mandatory for Degraded and Rolled Back deployments.
// trim: true turns whitespace-only notes into '', so !this.notes catches them.
deploymentSchema.pre('validate', function () {
  if (
    (this.status === 'Degraded' || this.status === 'Rolled Back') &&
    !this.notes
  ) {
    this.invalidate(
      'notes',
      'Notes are required when status is Degraded or Rolled Back'
    );
  }
});

// Newest-first listing
deploymentSchema.index({ createdAt: -1 });
// Latest deployment per service per environment (dashboard health logic)
deploymentSchema.index({ serviceName: 1, environment: 1, createdAt: -1 });

module.exports = mongoose.model('Deployment', deploymentSchema);