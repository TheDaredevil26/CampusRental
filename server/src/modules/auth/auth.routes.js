import express from 'express';
import * as authController from './auth.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = express.Router();

router.post('/dev-login', authController.devLogin);
router.get('/me', requireAuth, authController.getMe);
router.post('/verify-college', requireAuth, authController.verifyCollege);
router.post('/logout', authController.logout);
router.get('/user/:id', requireAuth, authController.getUserProfile);

export default router;
