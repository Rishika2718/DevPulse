// Workaround: some home routers return bad SRV responses to Node's resolver
require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();
const connectDB = require('./config/db');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json());
app.use(morgan('dev'));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'devpulse-api',
    timestamp: new Date().toISOString(),
  });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`DevPulse API running on port ${PORT}`);
  });
});