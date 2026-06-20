const express = require('express');
const router = express.Router();
const homeController = require('../controllers/homeController');

router.get('/', homeController.homePage);
router.get('/schedule', homeController.schedulePage);
router.get('/teacher', homeController.teacherPage);
router.get('/contacts', homeController.contactsPage);
router.post('/contact', (req, res, next) => { console.log('HIT POST /contact'); next(); }, homeController.postContact);

router.get('/costume-designer', homeController.costumeDesignerPage);


// Age group pages
router.get('/groups/beginners', homeController.beginnersPage);
router.get('/groups/advanced', homeController.advancedPage);
router.get('/groups/adults', homeController.adultsPage);

module.exports = router;
