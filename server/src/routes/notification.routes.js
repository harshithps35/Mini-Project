const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const notificationService = require('../services/notification.service');

router.get('/', authenticate, async (req, res, next) => {
  try {
    const list = await notificationService.getUserNotifications(req.user.id);
    res.json({ success: true, data: list });
  } catch (err) {
    next(err);
  }
});

router.put('/:id/read', authenticate, async (req, res, next) => {
  try {
    await notificationService.markAsRead(req.params.id, req.user.id);
    res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
