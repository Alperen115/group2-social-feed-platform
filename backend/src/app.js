const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const userRoutes = require('./api/routes/userRoutes');
const postRoutes = require('./api/routes/postRoutes');
const followRoutes = require('./api/routes/followRoutes');
const feedRoutes = require('./api/routes/feedRoutes');
const feedCtrl = require('./api/controllers/feedCtrl');
const { getDependencyStatus } = require('./api/services/layerGateway');
const notFoundHandler = require('./middleware/notFoundHandler');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// 1. Core security, CORS, request logging, and JSON body parsing middleware
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || '*' }));
app.use(morgan('dev'));
app.use(express.json());

// 2. Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'group2-social-feed-api',
    dependencies: getDependencyStatus(),
    timestamp: new Date().toISOString(),
  });
});

// 3. Domain REST routes
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/feed', feedRoutes);
app.get('/api/events/recent', feedCtrl.getRecentEvents);

// 4. Catch-all 404 and centralized error handler (must stay last)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;