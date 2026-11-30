const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAuth, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.get('/summary', adminController.getAdminSummary);
router.get('/users', adminController.listUsers);
router.patch('/users/:id', adminController.updateUser);
router.get('/class-groups', adminController.listClassGroups);
router.post('/class-groups', adminController.createClassGroup);
router.delete('/class-groups/:id', adminController.deleteClassGroup);
router.get('/audit-logs', adminController.listAuditLogs);

module.exports = router;
