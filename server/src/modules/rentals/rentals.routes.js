import express from 'express';
import * as rentalsController from './rentals.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { ensureProfileCompleted } from '../../middleware/ensureProfileCompleted.js';

const router = express.Router();

router.post('/', requireAuth, ensureProfileCompleted, rentalsController.requestRental);
router.get('/', requireAuth, ensureProfileCompleted, rentalsController.listMyRentals);
router.get('/:id', requireAuth, ensureProfileCompleted, rentalsController.getById);
router.patch('/:id/confirm', requireAuth, ensureProfileCompleted, rentalsController.confirmRental);
router.patch('/:id/reject', requireAuth, ensureProfileCompleted, rentalsController.rejectRental);
router.patch('/:id/cancel', requireAuth, ensureProfileCompleted, rentalsController.cancelRental);
router.post('/:id/handoff', requireAuth, ensureProfileCompleted, rentalsController.handoff);
router.post('/:id/return', requireAuth, ensureProfileCompleted, rentalsController.initiateReturn);
router.post('/:id/complete', requireAuth, ensureProfileCompleted, rentalsController.completeReturn);
router.post('/:id/dispute', requireAuth, ensureProfileCompleted, rentalsController.dispute);
router.post('/:id/resolve', requireAuth, ensureProfileCompleted, rentalsController.resolve);
router.post('/:id/resolve-amicable', requireAuth, ensureProfileCompleted, rentalsController.resolveAmicable);

export default router;
