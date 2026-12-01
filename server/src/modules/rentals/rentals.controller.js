import * as rentalsService from './rentals.service.js';
import prisma from '../../prisma.js';

export const requestRental = async (req, res, next) => {
  try {
    const { listingId, requestedFrom, requestedTo } = req.body;
    if (!listingId || !requestedFrom || !requestedTo) {
      return res.status(400).json({ error: 'listingId, requestedFrom, and requestedTo are required.' });
    }

    const rental = await rentalsService.createRequest(req.user.id, listingId, requestedFrom, requestedTo);
    res.status(201).json({ message: 'Rental request created.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const confirmRental = async (req, res, next) => {
  try {
    const rental = await rentalsService.confirmRequest(req.user.id, req.params.id);
    res.status(200).json({ message: 'Rental request confirmed.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const rejectRental = async (req, res, next) => {
  try {
    const rental = await rentalsService.rejectRequest(req.user.id, req.params.id);
    res.status(200).json({ message: 'Rental request rejected.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const cancelRental = async (req, res, next) => {
  try {
    const rental = await rentalsService.cancelRequest(req.user.id, req.params.id);
    res.status(200).json({ message: 'Rental cancelled.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const handoff = async (req, res, next) => {
  try {
    const { handoffQrToken } = req.body;
    if (!handoffQrToken) {
      return res.status(400).json({ error: 'handoffQrToken is required.' });
    }

    const rental = await rentalsService.handoffRental(req.user.id, req.params.id, handoffQrToken);
    res.status(200).json({ message: 'Handoff scan successful. Rental active.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const initiateReturn = async (req, res, next) => {
  try {
    const rental = await rentalsService.initiateReturn(req.user.id, req.params.id);
    res.status(200).json({ message: 'Return initiated.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const completeReturn = async (req, res, next) => {
  try {
    const { returnQrToken } = req.body;
    if (!returnQrToken) {
      return res.status(400).json({ error: 'returnQrToken is required.' });
    }

    const rental = await rentalsService.completeReturn(req.user.id, req.params.id, returnQrToken);
    res.status(200).json({ message: 'Return scan successful. Completed.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const dispute = async (req, res, next) => {
  try {
    const { comment } = req.body;
    if (!comment) {
      return res.status(400).json({ error: 'dispute comment is required.' });
    }

    const rental = await rentalsService.disputeRental(req.user.id, req.params.id, comment);
    res.status(200).json({ message: 'Dispute filed successfully.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const resolve = async (req, res, next) => {
  try {
    const { resolution } = req.body;
    const rental = await rentalsService.resolveDispute(req.params.id, resolution, req.user.id);
    res.status(200).json({ message: 'Dispute resolved.', rental });
  } catch (error) {
    res.status(error.status || 400).json({ error: error.message });
  }
};

export const getById = async (req, res, next) => {
  try {
    const rental = await prisma.rental.findUnique({
      where: { id: req.params.id },
      include: {
        listing: true,
        taker: { select: { id: true, name: true, avatar_url: true, taker_score: true, personal_email: true, college_email: true } },
        lender: { select: { id: true, name: true, avatar_url: true, lender_score: true, personal_email: true, college_email: true } },
        transactions: true
      }
    });

    if (!rental) {
      return res.status(404).json({ error: 'Rental not found.' });
    }

    const isTaker = rental.taker_id === req.user.id;
    const isLender = rental.lender_id === req.user.id;
    if (!isTaker && !isLender) {
      return res.status(403).json({ error: 'Not authorized to view this rental.' });
    }

    // Only expose the active QR token to the taker (who displays it for the lender to scan)
    const sanitizedRental = {
      ...rental,
      handoff_qr_token: isTaker && rental.status === 'confirmed' ? rental.handoff_qr_token : null,
      return_qr_token: isTaker && rental.status === 'return_pending' ? rental.return_qr_token : null
    };

    res.status(200).json({ rental: sanitizedRental });
  } catch (error) {
    next(error);
  }
};

export const listMyRentals = async (req, res, next) => {
  try {
    const rentals = await prisma.rental.findMany({
      where: {
        OR: [
          { taker_id: req.user.id },
          { lender_id: req.user.id }
        ]
      },
      include: {
        listing: true,
        taker: { select: { id: true, name: true, avatar_url: true } },
        lender: { select: { id: true, name: true, avatar_url: true } }
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    res.status(200).json({ rentals });
  } catch (error) {
    next(error);
  }
};

export const resolveAmicable = async (req, res, next) => {
  try {
    const rental = await rentalsService.resolveDisputeAmicably(req.user.id, req.params.id);
    res.status(200).json({ message: 'Dispute resolved amicably.', rental });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
