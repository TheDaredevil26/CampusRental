import prisma from '../../prisma.js';

export const createListing = async (userId, data) => {
  // 1. Get user to retrieve their institution_id
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user || !user.college_verified) {
    throw new Error('You must verify your college email before listing items.');
  }

  const declaredValNumeric = parseFloat(data.declaredValue);
  if (data.category === 'heavy_electronics' && declaredValNumeric < 5000) {
    throw new Error('Declared value for heavy electronics must be at least ₹5,000.');
  }
  const finalCategory = data.category;

  // 2. Create the listing
  const listing = await prisma.listing.create({
    data: {
      owner_id: userId,
      institution_id: user.institution_id,
      title: data.title,
      description: data.description,
      category: finalCategory,
      declared_value: declaredValNumeric,
      rent_price: parseFloat(data.rentPrice),
      rent_unit: data.rentUnit || 'per_day',
      availability_from: new Date(data.availabilityFrom),
      availability_to: new Date(data.availabilityTo),
      can_handoff_in: data.canHandoffIn ? parseInt(data.canHandoffIn) : null,
      constraints: data.constraints || null,
      photos: data.photos || []
    }
  });

  return listing;
};

export const getListings = async (institutionId, filters = {}) => {
  const { category, search, availableFrom, availableTo, canHandoffIn } = filters;

  const where = {
    institution_id: institutionId,
    status: 'active'
  };

  // Category filter
  if (category) {
    where.category = category;
  }

  // Availability filters
  if (availableFrom) {
    where.availability_from = {
      lte: new Date(availableFrom)
    };
  }
  if (availableTo) {
    where.availability_to = {
      gte: new Date(availableTo)
    };
  }

  // Handoff urgency filter
  if (canHandoffIn) {
    where.can_handoff_in = {
      lte: parseInt(canHandoffIn)
    };
  }

  // Search filter (Postgres FTS GIN index / Search query)
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } }
    ];
  }

  const listings = await prisma.listing.findMany({
    where,
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          avatar_url: true,
          lender_score: true
        }
      }
    },
    orderBy: {
      created_at: 'desc'
    }
  });

  return listings;
};

export const getListingById = async (id, userInstitutionId) => {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          avatar_url: true,
          lender_score: true,
          taker_score: true,
          created_at: true
        }
      }
    }
  });

  // Strict Tenant isolation: If listing is from different campus, return 404
  if (!listing || listing.status === 'deleted' || listing.institution_id !== userInstitutionId) {
    const error = new Error('Listing not found.');
    error.status = 404;
    throw error;
  }

  return listing;
};

export const updateListing = async (id, userId, data) => {
  const listing = await prisma.listing.findUnique({
    where: { id }
  });

  if (!listing || listing.status === 'deleted') {
    const error = new Error('Listing not found.');
    error.status = 404;
    throw error;
  }

  if (listing.owner_id !== userId) {
    const error = new Error('Not authorized to modify this listing.');
    error.status = 403;
    throw error;
  }

  const declaredValNumeric = parseFloat(data.declaredValue);
  if (data.category === 'heavy_electronics' && declaredValNumeric < 5000) {
    throw new Error('Declared value for heavy electronics must be at least ₹5,000.');
  }
  const finalCategory = data.category;

  return await prisma.listing.update({
    where: { id },
    data: {
      title: data.title,
      description: data.description,
      category: finalCategory,
      declared_value: declaredValNumeric,
      rent_price: parseFloat(data.rentPrice),
      rent_unit: data.rentUnit,
      availability_from: data.availabilityFrom ? new Date(data.availabilityFrom) : undefined,
      availability_to: data.availabilityTo ? new Date(data.availabilityTo) : undefined,
      can_handoff_in: data.canHandoffIn ? parseInt(data.canHandoffIn) : undefined,
      constraints: data.constraints,
      photos: data.photos,
      status: data.status
    }
  });
};

export const deleteListing = async (id, userId) => {
  const listing = await prisma.listing.findUnique({
    where: { id }
  });

  if (!listing) {
    const error = new Error('Listing not found.');
    error.status = 404;
    throw error;
  }

  if (listing.owner_id !== userId) {
    const error = new Error('Not authorized to delete this listing.');
    error.status = 403;
    throw error;
  }

  // Soft delete
  return await prisma.listing.update({
    where: { id },
    data: { status: 'deleted' }
  });
};

// Toggle Listing state to Closed (Paused)
export const closeListing = async (id, userId) => {
  const listing = await prisma.listing.findUnique({
    where: { id }
  });

  if (!listing || listing.status === 'deleted') {
    const error = new Error('Listing not found.');
    error.status = 404;
    throw error;
  }

  if (listing.owner_id !== userId) {
    const error = new Error('Not authorized to close this listing.');
    error.status = 403;
    throw error;
  }

  // Check for any active requests or rentals
  const activeRentalsCount = await prisma.rental.count({
    where: {
      listing_id: id,
      status: {
        in: ['requested', 'confirmed', 'handed_off', 'active', 'return_pending', 'disputed']
      }
    }
  });

  if (activeRentalsCount > 0) {
    const error = new Error('Cannot close listing: item is currently bound to active requests or rentals.');
    error.status = 400;
    throw error;
  }

  return await prisma.listing.update({
    where: { id },
    data: { status: 'paused' }
  });
};
