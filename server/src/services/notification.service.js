const prisma = require('../config/database');

class NotificationService {
  async send({ userId, propertyId, type, title, message, link }) {
    return await prisma.notification.create({
      data: {
        userId,
        propertyId,
        type,
        title,
        message,
        link,
      },
    });
  }

  async markAsRead(notificationId, userId) {
    return await prisma.notification.updateMany({
      where: {
        id: notificationId,
        userId,
      },
      data: {
        isRead: true,
      },
    });
  }

  async getUserNotifications(userId) {
    return await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}

module.exports = new NotificationService();
