const express = require('express');
const { authenticate } = require('../middlewares/auth');
const { getUserDashboard, getAnalytics, getPostAnalytics } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/user', authenticate, getUserDashboard);
router.get('/analytics', authenticate, getAnalytics);
router.get('/post/:postId', authenticate, getPostAnalytics);

module.exports = router;

