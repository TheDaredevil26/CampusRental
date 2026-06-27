import express from 'express';
import * as reviewsController from './reviews.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { ensureProfileCompleted } from '../../middleware/ensureProfileCompleted.js';

const router = express.Router();

router.post('/', requireAuth, ensureProfileCompleted, reviewsController.create);
router.get('/user/:userId', requireAuth, ensureProfileCompleted, reviewsController.getByUserId);

export default router;
