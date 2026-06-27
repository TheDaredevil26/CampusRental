import * as listingsService from './listings.service.js';
import { uploadToSupabase } from '../../utils/storage.js';

export const create = async (req, res, next) => {
  try {
    const photos = [];
    
    // Process binary files if uploaded via multipart/form-data
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const publicUrl = await uploadToSupabase(file);
        photos.push(publicUrl);
      }
    } 
    // Fallback if client-side bypass sent raw URL
    else if (req.body.photoUrl) {
      photos.push(req.body.photoUrl);
    }

    const listingData = {
      ...req.body,
      photos
    };

    const listing = await listingsService.createListing(req.user.id, listingData);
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
    const listing = await listingsService.getListingById(req.params.id, req.user.institution_id);
    res.status(200).json({ listing });
  } catch (error) {
    res.status(error.status || 404).json({ error: error.message });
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

export const close = async (req, res, next) => {
  try {
    const listing = await listingsService.closeListing(req.params.id, req.user.id);
    res.status(200).json({ message: 'Listing closed and paused successfully.', listing });
  } catch (error) {
    res.status(error.status || 400).json({ error: error.message });
  }
};
