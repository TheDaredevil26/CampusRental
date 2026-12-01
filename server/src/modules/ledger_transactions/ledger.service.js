import prisma from '../../prisma.js';

export const getMyTransactions = async (userId) => {
  return await prisma.ledgerTransaction.findMany({
    where: {
      OR: [
        { payer_id: userId },
        { payee_id: userId }
      ]
    },
    include: {
      rental: {
        include: {
          listing: {
            select: {
              title: true
            }
          }
        }
      },
      payer: { select: { id: true, name: true } },
      payee: { select: { id: true, name: true } }
    },
    orderBy: {
      created_at: 'desc'
    }
  });
};

export const getRentalTransactions = async (rentalId, userId) => {
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
    select: { taker_id: true, lender_id: true }
  });

  if (!rental) {
    const err = new Error('Rental not found.');
    err.status = 404;
    throw err;
  }

  if (rental.taker_id !== userId && rental.lender_id !== userId) {
    const err = new Error('Not authorized to view transactions for this rental.');
    err.status = 403;
    throw err;
  }

  return await prisma.ledgerTransaction.findMany({
    where: { rental_id: rentalId },
    include: {
      payer: { select: { id: true, name: true } },
      payee: { select: { id: true, name: true } }
    },
    orderBy: {
      created_at: 'asc'
    }
  });
};
