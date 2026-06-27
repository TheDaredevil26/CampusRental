import express from 'express';
import * as ledgerController from './ledger.controller.js';
import { requireAuth } from '../../middleware/requireAuth.js';

const router = express.Router();

router.get('/', requireAuth, ledgerController.getMyTransactions);
router.get('/rental/:rentalId', requireAuth, ledgerController.getRentalTransactions);

export default router;
