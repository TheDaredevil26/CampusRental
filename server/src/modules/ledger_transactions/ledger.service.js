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

export const getRentalTransactions = async (rentalId) => {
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
