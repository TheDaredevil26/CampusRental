import express from 'express';
import * as rentalsController from './rentals.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = express.Router();

router.post('/', requireAuth, rentalsController.requestRental);
router.get('/', requireAuth, rentalsController.listMyRentals);
router.get('/:id', requireAuth, rentalsController.getById);
router.patch('/:id/confirm', requireAuth, rentalsController.confirmRental);
router.patch('/:id/reject', requireAuth, rentalsController.rejectRental);
router.patch('/:id/cancel', requireAuth, rentalsController.cancelRental);
router.post('/:id/handoff', requireAuth, rentalsController.handoff);
router.post('/:id/return', requireAuth, rentalsController.initiateReturn);
router.post('/:id/complete', requireAuth, rentalsController.completeReturn);
router.post('/:id/dispute', requireAuth, rentalsController.dispute);
router.post('/:id/resolve', requireAuth, rentalsController.resolve);
router.post('/:id/resolve-amicable', requireAuth, rentalsController.resolveAmicable);

export default router;
