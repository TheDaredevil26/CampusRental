import * as notificationsService from './notifications.service.js';

export const getUnread = async (req, res, next) => {
  try {
    const notifications = await notificationsService.getUnreadNotifications(req.user.id);
    res.status(200).json({ notifications });
  } catch (error) {
    next(error);
  }
};

export const markRead = async (req, res, next) => {
  try {
    await notificationsService.markAllAsRead(req.user.id);
    res.status(200).json({ message: 'Notifications marked as read.' });
  } catch (error) {
    next(error);
  }
};
