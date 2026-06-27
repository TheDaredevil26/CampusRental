import jwt from 'jsonwebtoken';
import prisma from '../prisma.js';

export const requireAuth = async (req, res, next) => {
  try {
    let token = null;

    // 1. Try to read token from cookies
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    } 
    // 2. Try to read from Authorization header
    else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ error: 'Authentication required. No token provided.' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { institution: true }
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found or disabled.' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account is deactivated.' });
    }

    // JWT Identity Refresh: Match static emails against request headers if present
    const headerEmail = req.headers['x-user-email'] || req.headers['x-user-personal-email'] || req.headers['x-user-college-email'];
    if (headerEmail && headerEmail.toLowerCase() !== user.personal_email.toLowerCase() && (!user.college_email || headerEmail.toLowerCase() !== user.college_email.toLowerCase())) {
      return res.status(403).json({ error: 'Identity verification failed: headers do not match secure token identity.' });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ error: 'Authentication failed. Invalid or expired token.' });
  }
};
