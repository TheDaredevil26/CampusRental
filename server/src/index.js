import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import prisma from './prisma.js';
import { errorHandler } from './middleware/errorHandler.js';
import passport from './config/passport.js';

// Import routes
import authRouter from './modules/auth/auth.routes.js';
import listingsRouter from './modules/listings/listings.routes.js';
import rentalsRouter from './modules/rentals/rentals.routes.js';
import ledgerRouter from './modules/ledger_transactions/ledger.routes.js';
import reviewsRouter from './modules/reviews/reviews.routes.js';
import notificationsRouter from './modules/notifications/notifications.routes.js';
import eventsRouter from './modules/events/events.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());

// Base health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', uptime: process.uptime() });
});

// Register module routes
app.use('/api/auth', authRouter);
app.use('/api/listings', listingsRouter);
app.use('/api/rentals', rentalsRouter);
app.use('/api/ledger', ledgerRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/events', eventsRouter);

// Global Error Handler
app.use(errorHandler);

// Seed function for default institutions in dev environment
const seedDefaultInstitutions = async () => {
  try {
    const count = await prisma.institution.count();
    if (count === 0) {
      await prisma.institution.createMany({
        data: [
          { name: 'IIT Bombay Campus', email_domain: 'iitb.ac.in' },
          { name: 'Stanford University Campus', email_domain: 'stanford.edu' },
          { name: 'MIT Campus', email_domain: 'mit.edu' }
        ]
      });
      console.log('Seeded default institutions: iitb.ac.in, stanford.edu, mit.edu');
    }
  } catch (err) {
    console.error('Error seeding default institutions:', err);
  }
};

// Start Server
const server = app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await seedDefaultInstitutions();
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
  await prisma.$disconnect();
});
