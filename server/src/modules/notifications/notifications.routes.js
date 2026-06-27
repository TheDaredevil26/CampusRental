import express from 'express';
import * as notificationsController from './notifications.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = express.Router();

router.get('/', requireAuth, notificationsController.getUnread);
router.patch('/read', requireAuth, notificationsController.markRead);

export default router;
