import prisma from '../../prisma.js';
import { acquireLock } from '../../utils/lock.js';
import { broadcastNotification } from '../events/events.service.js';
import { enqueueRentalClose } from './rentals.queue.js';
import crypto from 'crypto';

// Helper to check concurrency and lock listing row-level in Postgres
const lockListingRow = async (tx, listingId) => {
  // Use Prisma raw query to select listing FOR UPDATE
  const queryResult = await tx.$queryRawUnsafe(
    `SELECT * FROM listings WHERE id = $1::uuid FOR UPDATE`,
    listingId
  );
  if (!queryResult || queryResult.length === 0) {
    throw new Error('Listing not found or failed to lock.');
  }
  return queryResult[0];
};

// 1. Request a rental (Taker action)
export const createRequest = async (takerId, listingId, requestedFrom, requestedTo) => {
  // Acquire Redis distributed lock
  const lock = await acquireLock(listingId, 5);
  if (!lock) {
    throw new Error('Another booking request is processing for this item. Please try again.');
  }

  try {
    const fromDate = new Date(requestedFrom);
    const toDate = new Date(requestedTo);
    if (fromDate >= toDate) {
      throw new Error('Requested start date must be before end date.');
    }

    // Run in Prisma transaction
    const rental = await prisma.$transaction(async (tx) => {
      // Postgres row-level lock (FOR UPDATE)
      const listing = await lockListingRow(tx, listingId);

      const taker = await tx.user.findUnique({
        where: { id: takerId }
      });

      if (listing.institution_id !== taker.institution_id) {
        throw new Error('Tenant Boundary Mismatch: You cannot borrow items from another college campus.');
      }

      if (listing.status !== 'active') {
        throw new Error('This listing is not currently available for rent.');
      }

      if (listing.owner_id === takerId) {
        throw new Error('You cannot rent your own item.');
      }

      // Check if user already has a pending or active request/rental for this listing
      const existingRequest = await tx.rental.findFirst({
        where: {
          listing_id: listingId,
          taker_id: takerId,
          status: {
            in: ['requested', 'confirmed', 'active', 'return_pending']
          }
        }
      });

      if (existingRequest) {
        throw new Error('You already have a pending or active request for this item.');
      }

      // Check dates overlap with listing availability
      if (fromDate < new Date(listing.availability_from) || toDate > new Date(listing.availability_to)) {
        throw new Error('Requested dates are outside the available window.');
      }

      // Calculate rent price
      const diffMs = toDate - fromDate;
      let duration = Math.ceil(diffMs / (1000 * 60 * 60 * 24)); // Days
      if (listing.rent_unit === 'per_hour') {
        duration = Math.ceil(diffMs / (1000 * 60 * 60)); // Hours
      }

      const rentAmount = listing.rent_price * duration;

      // Calculate security deposit (Heavy electronics or > 5000 declared value)
      let depositAmount = 0;
      if (listing.category === 'heavy_electronics' || listing.declared_value > 5000) {
        // Set deposit as 50% of declared value
        depositAmount = listing.declared_value * 0.5;
      }

      const rental = await tx.rental.create({
        data: {
          listing_id: listingId,
          taker_id: takerId,
          lender_id: listing.owner_id,
          status: 'requested',
          requested_from: fromDate,
          requested_to: toDate,
          deposit_amount: depositAmount,
          rent_amount: rentAmount
        }
      });

      return rental;
    });

    // Notify lender in real-time
    await broadcastNotification(
      rental.lender_id,
      'request_received',
      { rentalId: rental.id, message: `New rental request for your item.` }
    );

    return rental;
  } finally {
    // Release Redis lock
    await lock.release();
  }
};

// 2. Confirm rental request (Lender action)
export const confirmRequest = async (lenderId, rentalId) => {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    include: { listing: true }
  });

  if (!rental) throw new Error('Rental not found.');
  if (rental.lender_id !== lenderId) throw new Error('Not authorized to confirm this request.');
  if (rental.status !== 'requested') throw new Error('Rental request is not in requested state.');

  const handoffToken = crypto.randomUUID();
  const returnToken = crypto.randomUUID();

  const updatedRental = await prisma.$transaction(async (tx) => {
    // Lock listing row
    await lockListingRow(tx, rental.listing_id);

    // Prevent double-booking: check for any other confirmed or active rental on this listing with overlapping dates
    const conflictingRental = await tx.rental.findFirst({
      where: {
        listing_id: rental.listing_id,
        id: { not: rentalId },
        status: {
          in: ['confirmed', 'handed_off', 'active', 'return_pending']
        },
        requested_from: { lt: rental.requested_to },
        requested_to: { gt: rental.requested_from }
      }
    });

    if (conflictingRental) {
      throw new Error('This listing already has a confirmed or active booking for overlapping dates.');
    }

    const updated = await tx.rental.update({
      where: { id: rentalId },
      data: {
        status: 'confirmed',
        handoff_qr_token: handoffToken,
        return_qr_token: returnToken
      }
    });

    // Create ledger transaction for Rent (PENDING until paid)
    await tx.ledgerTransaction.create({
      data: {
        rental_id: rentalId,
        payer_id: rental.taker_id,
        payee_id: lenderId,
        amount: rental.rent_amount,
        type: 'rent',
        status: 'PENDING'
      }
    });

    return updated;
  });

  // Notify taker
  await broadcastNotification(
    rental.taker_id,
    'confirmed',
    { rentalId, message: `Your request was confirmed by the lender.` }
  );

  return updatedRental;
};

// 3. Reject request (Lender action)
export const rejectRequest = async (lenderId, rentalId) => {
  const rental = await prisma.rental.findUnique({ where: { id: rentalId } });
  if (!rental) throw new Error('Rental not found.');
  if (rental.lender_id !== lenderId) throw new Error('Not authorized.');
  if (rental.status !== 'requested') throw new Error('Cannot reject.');

  const updated = await prisma.rental.update({
    where: { id: rentalId },
    data: { status: 'rejected' }
  });

  await broadcastNotification(
    rental.taker_id,
    'rejected',
    { rentalId, message: `Your request was rejected.` }
  );

  return updated;
};

// 4. Cancel request (Taker action before handoff)
export const cancelRequest = async (takerId, rentalId) => {
  const rental = await prisma.rental.findUnique({ where: { id: rentalId } });
  if (!rental) throw new Error('Rental not found.');
  if (rental.taker_id !== takerId) throw new Error('Not authorized.');
  if (rental.status !== 'requested' && rental.status !== 'confirmed') {
    throw new Error('Cannot cancel at this stage.');
  }

  const updated = await prisma.rental.update({
    where: { id: rentalId },
    data: { status: 'cancelled' }
  });

  await broadcastNotification(
    rental.lender_id,
    'cancelled',
    { rentalId, message: `The taker cancelled the booking.` }
  );

  return updated;
};

// 5. Handoff item (Lender scans taker's QR)
export const handoffRental = async (lenderId, rentalId, handoffQrToken) => {
  // Acquire Redis lock to prevent double clicks
  const lock = await acquireLock(rentalId, 5);
  if (!lock) throw new Error('Handoff processing in progress.');

  try {
    const rental = await prisma.rental.findUnique({
      where: { id: rentalId },
      include: { listing: true }
    });

    if (!rental) throw new Error('Rental not found.');
    if (rental.lender_id !== lenderId) throw new Error('Not authorized.');
    if (rental.status !== 'confirmed') throw new Error('Handoff requires confirmed status.');
    if (rental.handoff_qr_token !== handoffQrToken) {
      throw new Error('Invalid handoff QR token.');
    }

    const updatedRental = await prisma.$transaction(async (tx) => {
      // Lock listing row and verify listing is currently active (not already rented out)
      const lockedListing = await lockListingRow(tx, rental.listing_id);
      if (lockedListing.status !== 'active') {
        throw new Error('Listing is not currently available for handoff (already rented or paused).');
      }

      // Transition state
      const updated = await tx.rental.update({
        where: { id: rentalId },
        data: {
          status: 'handed_off', // transitions to handed_off -> active
          actual_handoff: new Date()
        }
      });

      // Move instantly to active
      const activeRental = await tx.rental.update({
        where: { id: rentalId },
        data: { status: 'active' }
      });

      // Mark listing status as rented
      await tx.listing.update({
        where: { id: rental.listing_id },
        data: { status: 'rented' }
      });

      // Mark the Rent payment as COMPLETED (simulated UPI callback/flow)
      await tx.ledgerTransaction.updateMany({
        where: { rental_id: rentalId, type: 'rent' },
        data: { status: 'COMPLETED' }
      });

      // Hold security deposit in Escrow if applicable
      if (rental.deposit_amount > 0) {
        await tx.ledgerTransaction.create({
          data: {
            rental_id: rentalId,
            payer_id: rental.taker_id,
            payee_id: lenderId,
            amount: rental.deposit_amount,
            type: 'deposit',
            status: 'ESCROW_HELD'
          }
        });
      }

      return activeRental;
    });

    // Notify taker
    await broadcastNotification(
      rental.taker_id,
      'handed_off',
      { rentalId, message: `Item handed off. Your rental is now active!` }
    );

    return updatedRental;
  } finally {
    await lock.release();
  }
};

// 6. Initiate return (Taker action)
export const initiateReturn = async (takerId, rentalId) => {
  const rental = await prisma.rental.findUnique({ where: { id: rentalId } });
  if (!rental) throw new Error('Rental not found.');
  if (rental.taker_id !== takerId) throw new Error('Not authorized.');
  if (rental.status !== 'active') throw new Error('Can only return an active rental.');

  const updated = await prisma.rental.update({
    where: { id: rentalId },
    data: { status: 'return_pending' }
  });

  await broadcastNotification(
    rental.lender_id,
    'return_initiated',
    { rentalId, message: `The taker has initiated the return. Please scan their return QR.` }
  );

  return updated;
};

// 7. Complete return (Lender scans taker's return QR)
export const completeReturn = async (lenderId, rentalId, returnQrToken) => {
  const lock = await acquireLock(rentalId, 5);
  if (!lock) throw new Error('Return processing in progress.');

  try {
    const rental = await prisma.rental.findUnique({
      where: { id: rentalId },
      include: { listing: true }
    });

    if (!rental) throw new Error('Rental not found.');
    if (rental.lender_id !== lenderId) throw new Error('Not authorized.');
    if (rental.status !== 'return_pending') throw new Error('Rental return is not pending.');
    if (rental.return_qr_token !== returnQrToken) {
      throw new Error('Invalid return QR token.');
    }

    const updatedRental = await prisma.$transaction(async (tx) => {
      await lockListingRow(tx, rental.listing_id);

      const completed = await tx.rental.update({
        where: { id: rentalId },
        data: {
          status: 'completed',
          actual_return: new Date()
        }
      });

      // Restore listing availability
      await tx.listing.update({
        where: { id: rental.listing_id },
        data: { status: 'active' }
      });

      return completed;
    });

    // Enqueue delayed background job for auto-closing in 2 hours
    await enqueueRentalClose(rentalId);

    // Notify taker
    await broadcastNotification(
      rental.taker_id,
      'completed',
      { rentalId, message: `Return completed! 2-hour dispute window has started.` }
    );

    return updatedRental;
  } finally {
    await lock.release();
  }
};

// 8. Dispute rental (Lender or Taker action)
export const disputeRental = async (userId, rentalId, comment) => {
  const rental = await prisma.rental.findUnique({ where: { id: rentalId } });
  if (!rental) throw new Error('Rental not found.');
  if (rental.lender_id !== userId && rental.taker_id !== userId) {
    throw new Error('Not authorized.');
  }
  if (rental.status !== 'completed') {
    throw new Error('Disputes can only be raised during the 2-hour completed window.');
  }

  // Verify within 2 hours
  const returnTime = new Date(rental.actual_return);
  const diffMs = new Date() - returnTime;
  if (diffMs > 2 * 60 * 60 * 1000) {
    throw new Error('Dispute window of 2 hours has expired.');
  }

  const updated = await prisma.rental.update({
    where: { id: rentalId },
    data: { status: 'disputed' }
  });

  const notifyUser = userId === rental.lender_id ? rental.taker_id : rental.lender_id;
  await broadcastNotification(
    notifyUser,
    'disputed',
    { rentalId, message: `A dispute has been raised: "${comment}"` }
  );

  return updated;
};

// 9. Resolve dispute (Participant action)
export const resolveDispute = async (rentalId, resolution, userId) => {
  const rental = await prisma.rental.findUnique({ where: { id: rentalId } });
  if (!rental) throw new Error('Rental not found.');
  if (userId && rental.lender_id !== userId && rental.taker_id !== userId) {
    const err = new Error('Not authorized to resolve this dispute.');
    err.status = 403;
    throw err;
  }
  if (rental.status !== 'disputed') throw new Error('Rental is not disputed.');

  const updated = await prisma.$transaction(async (tx) => {
    const updatedRental = await tx.rental.update({
      where: { id: rentalId },
      data: { status: 'resolved', deposit_released: true }
    });

    // Resolve ledger transaction: Release or refund
    if (rental.deposit_amount > 0) {
      // update Escrow status
      await tx.ledgerTransaction.updateMany({
        where: { rental_id: rentalId, type: 'deposit' },
        data: { status: 'COMPLETED' } // release escrow
      });

      // Create refund transaction if admin refunds taker
      if (resolution === 'refund_taker') {
        await tx.ledgerTransaction.create({
          data: {
            rental_id: rentalId,
            payer_id: rental.lender_id,
            payee_id: rental.taker_id,
            amount: rental.deposit_amount,
            type: 'deposit_refund',
            status: 'COMPLETED'
          }
        });
      }
    }

    return updatedRental;
  });

  await broadcastNotification(rental.taker_id, 'resolved', { rentalId, message: `Dispute resolved.` });
  await broadcastNotification(rental.lender_id, 'resolved', { rentalId, message: `Dispute resolved.` });

  return updated;
};

export const resolveDisputeAmicably = async (userId, rentalId) => {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId }
  });

  if (!rental) {
    throw new Error('Rental not found.');
  }

  if (rental.lender_id !== userId && rental.taker_id !== userId) {
    throw new Error('Not authorized to resolve this dispute.');
  }

  if (rental.status !== 'disputed') {
    throw new Error('Rental is not in disputed state.');
  }

  // Amicable resolution releases escrow deposit back or settles normally
  return await resolveDispute(rentalId, 'release_deposit', userId);
};
