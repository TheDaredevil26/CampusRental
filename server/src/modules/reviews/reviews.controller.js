import * as reviewsService from './reviews.service.js';

export const create = async (req, res, next) => {
  try {
    const review = await reviewsService.createReview(req.user.id, req.body);
    res.status(201).json({ message: 'Review submitted successfully.', review });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const getByUserId = async (req, res, next) => {
  try {
    const reviews = await reviewsService.getUserReviews(req.params.userId);
    res.status(200).json({ reviews });
  } catch (error) {
    next(error);
  }
};
