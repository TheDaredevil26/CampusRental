import * as listingsService from './listings.service.js';

export const create = async (req, res, next) => {
  try {
    const listing = await listingsService.createListing(req.user.id, req.body);
    res.status(201).json({ message: 'Listing created successfully.', listing });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const list = async (req, res, next) => {
  try {
    if (!req.user.institution_id) {
      return res.status(403).json({ error: 'Please verify your college email to browse listings.' });
    }

    const filters = {
      category: req.query.category,
      search: req.query.search,
      availableFrom: req.query.availableFrom,
      availableTo: req.query.availableTo,
      canHandoffIn: req.query.canHandoffIn
    };

    const listings = await listingsService.getListings(req.user.institution_id, filters);
    res.status(200).json({ listings });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const listing = await listingsService.getListingById(req.params.id);
    res.status(200).json({ listing });
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
};

export const update = async (req, res, next) => {
  try {
    const listing = await listingsService.updateListing(req.params.id, req.user.id, req.body);
    res.status(200).json({ message: 'Listing updated successfully.', listing });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};

export const remove = async (req, res, next) => {
  try {
    await listingsService.deleteListing(req.params.id, req.user.id);
    res.status(200).json({ message: 'Listing deleted successfully.' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
};
