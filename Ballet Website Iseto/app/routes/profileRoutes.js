const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const childController = require('../controllers/childController');
const { isAuthenticated } = require('../middleware/auth');

router.get('/', isAuthenticated, profileController.getProfile);
router.get('/add-child', isAuthenticated, profileController.getAddChild);
router.post('/add-child', isAuthenticated, profileController.postAddChild);
router.post('/delete-child/:id', isAuthenticated, profileController.deleteChild);
router.get('/child/:id', isAuthenticated, childController.getChildDetail);
router.post('/child/:id/upload-avatar', isAuthenticated, childController.uploadAvatar);

// Notification and Push Subscription Routes
router.post('/subscribe', isAuthenticated, profileController.postSubscribe);
router.post('/send-test-push', isAuthenticated, profileController.postSendTestPush);
router.get('/notifications', isAuthenticated, profileController.getNotifications);
router.post('/notifications/:id/read', isAuthenticated, profileController.postMarkAsRead);

module.exports = router;
