

const Notification = require('../models/Notification');

// Send NEW notifications to all users in resolverGroup
async function sendNewIncidentNotifications(resolverUserIds, incidentId) {
  const notifications = [];
  for (const userId of resolverUserIds) {
    const n = new Notification({
      userId,
      incidentId,
      type: 'NEW',
      read: false,
      createdAt: new Date(),
    });
    await n.save();
    notifications.push(n);
  }
  return { ok: true, data: notifications };
}

// Send ACCEPTED notifications to all users in resolverGroup except the accepter
async function sendAcceptedNotifications(resolverUserIds, acceptedByUserId, incidentId) {
  const notifications = [];
  for (const userId of resolverUserIds) {
    if (userId.toString() !== acceptedByUserId.toString()) {
      const n = new Notification({
        userId,
        incidentId,
        type: 'ACCEPTED',
        read: false,
        createdAt: new Date(),
      });
      await n.save();
      notifications.push(n);
    }
  }
  return { ok: true, data: notifications };
}

// Clear all notifications for an incident
async function clearAllIncidentNotifications(incidentId) {
  await Notification.deleteMany({ incidentId });
  return { ok: true };
}

// Get unread notifications for a user
async function getUserNotifications(userId) {
  const notifications = await Notification.find({ userId, read: false }).sort({ createdAt: -1 });
  return { ok: true, data: notifications };
}

// Mark a notification as read
async function markNotificationRead(notificationId, userId) {
  const notification = await Notification.findOne({ _id: notificationId, userId });
  if (!notification) return { ok: false, message: 'not_found' };
  notification.read = true;
  notification.updatedAt = new Date();
  await notification.save();
  return { ok: true, data: notification };
}

// Get unread count for a user
async function getUnreadCount(userId) {
  const count = await Notification.countDocuments({ userId, read: false });
  return count;
}

module.exports = {
  sendNewIncidentNotifications,
  sendAcceptedNotifications,
  clearAllIncidentNotifications,
  getUserNotifications,
  markNotificationRead,
  getUnreadCount,
};