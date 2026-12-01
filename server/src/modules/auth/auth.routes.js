import express from 'express';
import * as authController from './auth.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import passport from '../../config/passport.js';

const router = express.Router();

if (process.env.NODE_ENV !== 'production') {
  router.post('/dev-login', authController.devLogin);
}
router.get('/me', requireAuth, authController.getMe);
router.post('/verify-college', requireAuth, authController.verifyCollege);
router.post('/logout', authController.logout);
router.get('/user/:id', requireAuth, authController.getUserProfile);

router.post('/complete-onboarding', requireAuth, authController.completeOnboarding);
router.get('/institutions', authController.getInstitutions);

// Google OAuth routes
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/google/callback', passport.authenticate('google', { session: false, failureRedirect: `${process.env.CLIENT_URL || 'http://localhost:5173'}/login?error=OAuthFailed` }), authController.googleCallback);

export default router;
