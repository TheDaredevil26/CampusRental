import * as eventsService from './events.service.js';

export const notificationsStream = (req, res) => {
  const userId = req.user.id;

  // Set headers to keep connection open and disable proxy buffering
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || 'http://localhost:5173');
  res.setHeader('Access-Control-Allow-Credentials', 'true');

  // Send initial connection successful event
  res.write(`data: ${JSON.stringify({ message: 'Real-time notification stream connected.' })}\n\n`);

  // Register client
  eventsService.addConnection(userId, res);

  // Send a heartbeat ping every 30 seconds to keep connection alive
  const pingInterval = setInterval(() => {
    res.write(': ping\n\n');
  }, 30000);

  // Clean up on disconnect
  req.on('close', () => {
    clearInterval(pingInterval);
    eventsService.removeConnection(userId, res);
    res.end();
  });
};
