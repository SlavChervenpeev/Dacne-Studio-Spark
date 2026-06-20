const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { isAuthenticated, isAdmin } = require('../middleware/auth');

router.get('/', isAuthenticated, isAdmin, adminController.getDashboard);
router.post('/add-dance', isAuthenticated, isAdmin, adminController.addDance);
router.post('/delete-dance/:id', isAuthenticated, isAdmin, adminController.deleteDance);
router.post('/assign-dance', isAuthenticated, isAdmin, adminController.assignDance);
router.post('/remove-dance', isAuthenticated, isAdmin, adminController.removeDanceFromChild);
router.post('/add-bulletin', isAuthenticated, isAdmin, adminController.addBulletin);
router.post('/delete-bulletin/:id', isAuthenticated, isAdmin, adminController.deleteBulletin);
router.post('/messages/:id/read', isAuthenticated, isAdmin, adminController.markMessageRead);
router.post('/messages/:id/delete', isAuthenticated, isAdmin, adminController.deleteMessage);

module.exports = router;
