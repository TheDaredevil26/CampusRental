import express from 'express';
import * as eventsController from './events.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = express.Router();

router.get('/notifications', requireAuth, eventsController.notificationsStream);

export default router;
