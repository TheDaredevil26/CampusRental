import express from 'express';
import * as listingsController from './listings.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = express.Router();

router.post('/', requireAuth, listingsController.create);
router.get('/', requireAuth, listingsController.list);
router.get('/:id', requireAuth, listingsController.getById);
router.put('/:id', requireAuth, listingsController.update);
router.delete('/:id', requireAuth, listingsController.remove);

export default router;
