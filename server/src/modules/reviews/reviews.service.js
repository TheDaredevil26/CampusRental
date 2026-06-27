import prisma from '../../prisma.js';
import { recalculateUserScores } from '../trust/trust.service.js';

export const createReview = async (reviewerId, data) => {
  const { rentalId, score, comment } = data;

  if (!rentalId || !score) {
    throw new Error('rentalId and score (1-5) are required.');
  }

  if (score < 1 || score > 5) {
    throw new Error('Score must be between 1 and 5.');
  }

  // 1. Fetch rental
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId }
  });

  if (!rental) {
    throw new Error('Rental not found.');
  }

  // Verify state is closed
  if (rental.status !== 'closed' && rental.status !== 'resolved') {
    throw new Error('Reviews can only be submitted after the rental is closed or resolved.');
  }

  // Determine reviewer and reviewee roles
  let role;
  let revieweeId;

  if (rental.taker_id === reviewerId) {
    role = 'taker';
    revieweeId = rental.lender_id;
  } else if (rental.lender_id === reviewerId) {
    role = 'lender';
    revieweeId = rental.taker_id;
  } else {
    throw new Error('You are not a participant in this rental.');
  }

  // Create review
  const review = await prisma.review.create({
    data: {
      rental_id: rentalId,
      reviewer_id: reviewerId,
      reviewee_id: revieweeId,
      role: role,
      score: parseInt(score),
      comment: comment || null
    }
  });

  // Recalculate trust scores for the reviewee
  await recalculateUserScores(revieweeId);

  return review;
};

export const getUserReviews = async (userId) => {
  return await prisma.review.findMany({
    where: { reviewee_id: userId },
    include: {
      reviewer: {
        select: {
          id: true,
          name: true,
          avatar_url: true
        }
      }
    },
    orderBy: {
      created_at: 'desc'
    }
  });
};
