import prisma from '../../prisma.js';

// Map of userId -> Set of SSE response objects (allows multiple tabs/devices)
const activeConnections = new Map();

export const addConnection = (userId, res) => {
  if (!activeConnections.has(userId)) {
    activeConnections.set(userId, new Set());
  }
  activeConnections.get(userId).add(res);
  console.log(`SSE connection registered for user ${userId}. Active clients: ${activeConnections.get(userId).size}`);
};

export const removeConnection = (userId, res) => {
  if (activeConnections.has(userId)) {
    const userClients = activeConnections.get(userId);
    userClients.delete(res);
    if (userClients.size === 0) {
      activeConnections.delete(userId);
    }
    console.log(`SSE connection removed for user ${userId}.`);
  }
};

export const broadcastNotification = async (userId, type, payloadData) => {
  try {
    // 1. Persist notification in database
    const notification = await prisma.notification.create({
      data: {
        user_id: userId,
        type: type,
        payload: payloadData,
        is_read: false
      }
    });

    // 2. Check if user is currently online (has open SSE stream)
    const userClients = activeConnections.get(userId);
    if (userClients && userClients.size > 0) {
      const dataStr = JSON.stringify(notification);
      userClients.forEach(res => {
        res.write(`event: notification\n`);
        res.write(`data: ${dataStr}\n\n`);
      });
      console.log(`Real-time notification sent to user ${userId}: ${type}`);
    } else {
      console.log(`User ${userId} is offline. Notification saved to DB: ${type}`);
    }
  } catch (error) {
    console.error('Error broadcasting notification:', error);
  }
};
