import * as ledgerService from './ledger.service.js';

export const getMyTransactions = async (req, res, next) => {
  try {
    const transactions = await ledgerService.getMyTransactions(req.user.id);
    res.status(200).json({ transactions });
  } catch (error) {
    next(error);
  }
};

export const getRentalTransactions = async (req, res, next) => {
  try {
    const transactions = await ledgerService.getRentalTransactions(req.params.rentalId);
    res.status(200).json({ transactions });
  } catch (error) {
    next(error);
  }
};
