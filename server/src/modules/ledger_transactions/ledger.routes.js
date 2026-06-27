import express from 'express';
import * as ledgerController from './ledger.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';
import { ensureProfileCompleted } from '../../middleware/ensureProfileCompleted.js';

const router = express.Router();

router.get('/', requireAuth, ensureProfileCompleted, ledgerController.getMyTransactions);
router.get('/rental/:rentalId', requireAuth, ensureProfileCompleted, ledgerController.getRentalTransactions);

export default router;
