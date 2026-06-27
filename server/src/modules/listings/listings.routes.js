import express from 'express';
import * as listingsController from './listings.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { ensureProfileCompleted } from '../../middleware/ensureProfileCompleted.js';
import { upload } from '../../utils/storage.js';

const router = express.Router();

router.post('/', requireAuth, ensureProfileCompleted, upload.array('photos', 5), listingsController.create);
router.get('/', requireAuth, ensureProfileCompleted, listingsController.list);
router.get('/:id', requireAuth, ensureProfileCompleted, listingsController.getById);
router.put('/:id', requireAuth, ensureProfileCompleted, listingsController.update);
router.delete('/:id', requireAuth, ensureProfileCompleted, listingsController.remove);
router.patch('/:id/close', requireAuth, ensureProfileCompleted, listingsController.close);

export default router;
