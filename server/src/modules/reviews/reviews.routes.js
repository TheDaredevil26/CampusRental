import express from 'express';
import * as reviewsController from './reviews.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = express.Router();

router.post('/', requireAuth, reviewsController.create);
router.get('/user/:userId', requireAuth, reviewsController.getByUserId);

export default router;
