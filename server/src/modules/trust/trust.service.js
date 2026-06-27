import prisma from '../../prisma.js';

export const recalculateUserScores = async (userId) => {
  try {
    // 1. Fetch all reviews where this user is the reviewee
    const reviews = await prisma.review.findMany({
      where: { reviewee_id: userId }
    });

    // Reviews of this user as a lender (written by takers)
    const lenderReviews = reviews.filter(r => r.role === 'taker');
    
    // Reviews of this user as a taker (written by lenders)
    const takerReviews = reviews.filter(r => r.role === 'lender');

    let lenderScore = 5.0;
    if (lenderReviews.length > 0) {
      const sum = lenderReviews.reduce((acc, r) => acc + r.score, 0);
      lenderScore = sum / lenderReviews.length;
    }

    let takerScore = 5.0;
    if (takerReviews.length > 0) {
      const sum = takerReviews.reduce((acc, r) => acc + r.score, 0);
      takerScore = sum / takerReviews.length;
    }

    // Update user's scores in database
    await prisma.user.update({
      where: { id: userId },
      data: {
        lender_score: lenderScore,
        taker_score: takerScore
      }
    });

    console.log(`Recalculated scores for user ${userId}: Lender: ${lenderScore}, Taker: ${takerScore}`);
  } catch (error) {
    console.error(`Error recalculating scores for user ${userId}:`, error);
  }
};
