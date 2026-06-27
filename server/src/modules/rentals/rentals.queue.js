import { Queue, Worker } from 'bullmq';
import redis from '../../config/redis.js';
import prisma from '../../prisma.js';
import { broadcastNotification } from '../events/events.service.js';
import { recalculateUserScores } from '../trust/trust.service.js';

const QUEUE_NAME = 'rental-close-queue';

// 1. Create BullMQ Queue
export const rentalQueue = new Queue(QUEUE_NAME, {
  connection: redis
});

// 2. Helper to enqueue delayed close
export const enqueueRentalClose = async (rentalId) => {
  // 2 hours = 2 * 60 * 60 * 1000 ms = 7,200,000 ms
  const delay = 2 * 60 * 60 * 1000;
  
  console.log(`Enqueuing delayed close job for rental ${rentalId} with delay ${delay}ms`);
  await rentalQueue.add(
    'auto-close-job',
    { rentalId },
    { delay }
  );
};

// 3. Worker to process delayed auto-close
const worker = new Worker(
  QUEUE_NAME,
  async (job) => {
    const { rentalId } = job.data;
    console.log(`Processing auto-close job for rental: ${rentalId}`);

    try {
      // Fetch rental
      const rental = await prisma.rental.findUnique({
        where: { id: rentalId },
        include: { listing: true }
      });

      if (!rental) {
        console.warn(`Rental ${rentalId} not found in database. Skipping.`);
        return;
      }

      // Only transition to CLOSED if it is still in COMPLETED state (i.e. no DISPUTED flag has been raised)
      if (rental.status !== 'completed') {
        console.log(`Rental ${rentalId} is in status ${rental.status}, not completed. Skipping auto-close.`);
        return;
      }

      // Atomic transaction to close rental, release deposit and create ledger entry
      await prisma.$transaction(async (tx) => {
        // Re-fetch listing with row-level lock (FOR UPDATE)
        await tx.$queryRawUnsafe(`SELECT 1 FROM listings WHERE id = $1::uuid FOR UPDATE`, rental.listing_id);

        // 1. Transition rental status to closed
        await tx.rental.update({
          where: { id: rentalId },
          data: {
            status: 'closed',
            deposit_released: true
          }
        });

        // 2. Update escrow ledger transaction status to ESCROW_RELEASED
        await tx.ledgerTransaction.updateMany({
          where: { rental_id: rentalId, type: 'deposit', status: 'ESCROW_HELD' },
          data: { status: 'ESCROW_RELEASED' }
        });

        // 3. If there was a deposit, record a deposit refund transaction back to taker (simulated escrow release)
        if (rental.deposit_amount > 0) {
          await tx.ledgerTransaction.create({
            data: {
              rental_id: rentalId,
              payer_id: rental.lender_id, // Escrow releases back from lender account
              payee_id: rental.taker_id,
              amount: rental.deposit_amount,
              type: 'deposit_refund',
              status: 'COMPLETED'
            }
          });
        }
      });

      // 4. Recalculate scores for both lender and taker
      await recalculateUserScores(rental.lender_id);
      await recalculateUserScores(rental.taker_id);

      // 5. Broadcast SSE real-time notifications
      await broadcastNotification(
        rental.taker_id,
        'closed',
        { rentalId, message: `Your deposit has been released and review is now unlocked.` }
      );

      await broadcastNotification(
        rental.lender_id,
        'closed',
        { rentalId, message: `Rental closed. Reviews unlocked.` }
      );

      console.log(`Rental ${rentalId} closed and scores recalculated successfully.`);
    } catch (err) {
      console.error(`Error processing auto-close for rental ${rentalId}:`, err);
      throw err;
    }
  },
  { connection: redis }
);

worker.on('completed', (job) => {
  console.log(`Auto-close job ${job.id} completed successfully.`);
});

worker.on('failed', (job, err) => {
  console.error(`Auto-close job ${job?.id} failed:`, err);
});
