import prisma from '../../prisma.js';

export const getUnreadNotifications = async (userId) => {
  return await prisma.notification.findMany({
    where: {
      user_id: userId,
      is_read: false
    },
    orderBy: {
      created_at: 'desc'
    }
  });
};

export const markAllAsRead = async (userId) => {
  return await prisma.notification.updateMany({
    where: {
      user_id: userId,
      is_read: false
    },
    data: {
      is_read: true
    }
  });
};
