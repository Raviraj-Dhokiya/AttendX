const Notification = require('../models/Notification');

/**
 * Create a notification for a user and emit via socket if available
 */
const createNotification = async (io, userId, title, message, type = 'general', link = '') => {
  try {
    const notification = await Notification.create({
      user: userId,
      title,
      message,
      type,
      link,
    });

    // Emit real-time notification via socket if io is available
    if (io) {
      io.to(`user_${userId}`).emit('notification', {
        id: notification._id,
        title,
        message,
        type,
        link,
        createdAt: notification.createdAt,
      });
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error.message);
  }
};

/**
 * Bulk notify multiple users
 */
const bulkNotify = async (io, userIds, title, message, type = 'general') => {
  const promises = userIds.map((uid) => createNotification(io, uid, title, message, type));
  return Promise.allSettled(promises);
};

module.exports = { createNotification, bulkNotify };
