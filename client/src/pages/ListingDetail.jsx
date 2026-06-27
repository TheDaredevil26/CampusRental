import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../App.jsx';
import { Calendar, DollarSign, Clock, Shield, MapPin, Star, Sparkles, AlertCircle } from 'lucide-react';
import api from '../api.js';

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Custom interactive calendar timeline dates
  const [startIndex, setStartIndex] = useState(null);
  const [endIndex, setEndIndex] = useState(null);
  const [bookingError, setBookingError] = useState('');

  // Fetch listing by ID
  const { data: listingData, isLoading, error } = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const res = await api.get(`/listings/${id}`);
      return res.data.listing;
    }
  });

  const bookingMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/rentals', payload);
      return res.data;
    },
    onSuccess: () => {
      navigate('/my-rentals');
    },
    onError: (err) => {
      setBookingError(err.response?.data?.error || 'Failed to request rental. Concurrency lock may be active.');
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center bg-[#FDFBF7]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-[#005C53] border-gray-200"></div>
      </div>
    );
  }

  if (error || !listingData) {
    return (
      <div className="text-center py-20 bg-white border border-red-100 rounded-3xl">
        <p className="text-red-700 font-semibold">Listing not found or has been removed.</p>
        <Link to="/dashboard" className="text-[#005C53] font-bold hover:underline mt-4 inline-block">Back to Dashboard</Link>
      </div>
    );
  }

  const listing = listingData;
  const isOwner = user?.id === listing.owner_id;

  // Build the next 7 days starting from today for our custom booking grid
  const days = [];
  const startDay = new Date();
  for (let i = 0; i < 7; i++) {
    const day = new Date(startDay);
    day.setDate(startDay.getDate() + i);
    days.push(day);
  }

  const handleSelectDay = (index) => {
    setBookingError('');
    if (startIndex === null || (startIndex !== null && endIndex !== null)) {
      setStartIndex(index);
      setEndIndex(null);
    } else if (index < startIndex) {
      setStartIndex(index);
      setEndIndex(null);
    } else if (index === startIndex) {
      setStartIndex(null);
      setEndIndex(null);
    } else {
      setEndIndex(index);
    }
  };

  const getDayHighlightClass = (index) => {
    if (startIndex === index && endIndex === null) {
      return 'bg-[#005C53] text-white border-[#005C53]';
    }
    if (startIndex === index) {
      return 'bg-[#005C53] text-white border-[#005C53] rounded-l-2xl';
    }
    if (endIndex === index) {
      return 'bg-[#005C53] text-white border-[#005C53] rounded-r-2xl';
    }
    if (startIndex !== null && endIndex !== null && index > startIndex && index < endIndex) {
      return 'bg-[#8DE4B1]/30 text-slate-800 border-[#8DE4B1]/40';
    }
    return 'bg-white border-[#EAE6DF] text-slate-700 hover:border-slate-400';
  };

  // Convert custom calendar selection indices back to real ISO dates
  let requestedFrom = '';
  let requestedTo = '';
  let duration = 0;
  if (startIndex !== null) {
    const fromDate = new Date(days[startIndex]);
    fromDate.setHours(9, 0, 0, 0); // Default to 9 AM
    requestedFrom = fromDate.toISOString();

    if (endIndex !== null) {
      const toDate = new Date(days[endIndex]);
      toDate.setHours(18, 0, 0, 0); // Default to 6 PM return
      requestedTo = toDate.toISOString();
      duration = endIndex - startIndex + 1;
    }
  }

  // Calculate costs based on range
  const estimatedCost = duration * listing.rent_price;
  const requiresDeposit = listing.category === 'heavy_electronics' || listing.declared_value > 5000;
  const estimatedDeposit = requiresDeposit ? listing.declared_value * 0.5 : 0;

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (startIndex === null || endIndex === null) {
      setBookingError('Please select both start and end days on the custom calendar sheet.');
      return;
    }
    bookingMutation.mutate({
      listingId: id,
      requestedFrom,
      requestedTo
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 reveal-in">
      {/* Listing details */}
      <div className="lg:col-span-8 space-y-6">
        <div className="aspect-video w-full bg-[#F6F3EC] rounded-3xl overflow-hidden relative border border-[#EAE6DF]">
          {listing.photos && listing.photos.length > 0 ? (
            <img src={listing.photos[0]} alt={listing.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400 font-bold uppercase text-sm">
              No product photo attached
            </div>
          )}
          <span className="absolute top-4 right-4 rounded-full bg-[#005C53] text-white px-3 py-1 text-xs font-bold uppercase tracking-wider">
            {listing.category.replace('_', ' ')}
          </span>
        </div>

        <div className="space-y-4 text-left">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight font-outfit">{listing.title}</h1>
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap font-medium">
            {listing.description || 'No description provided.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[#EAE6DF] pt-6 text-left">
          <div className="bg-white border border-[#EAE6DF] p-5 rounded-2xl flex items-center gap-4 shadow-sm">
            <Clock className="text-[#005C53]" size={24} />
            <div>
              <span className="text-[9px] text-slate-400 font-bold uppercase">Handoff window</span>
              <p className="text-xs font-bold text-slate-800">Within {listing.can_handoff_in || '24'} hours</p>
            </div>
          </div>
          <div className="bg-white border border-[#EAE6DF] p-5 rounded-2xl flex items-center gap-4 shadow-sm">
            <MapPin className="text-[#005C53]" size={24} />
            <div>
              <span className="text-[9px] text-slate-400 font-bold uppercase">Constraints</span>
              <p className="text-xs font-bold text-slate-800 truncate">{listing.constraints || 'None specified'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Booking sidebar panel */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm space-y-6 text-left">
          <div className="pb-4 border-b border-[#EAE6DF]">
            <span className="text-[9px] text-slate-400 font-bold uppercase">Rate</span>
            <div className="text-3xl font-black text-slate-900 mt-1">
              ₹{listing.rent_price} <span className="text-xs font-semibold text-slate-400">/ {listing.rent_unit === 'per_hour' ? 'hour' : 'day'}</span>
            </div>
            <p className="text-xs text-slate-500 font-bold mt-2">
              Declared Value: <span className="text-slate-800">₹{listing.declared_value}</span>
            </p>
          </div>

          {/* Owner details */}
          <div className="flex items-center gap-4 bg-[#F6F3EC]/50 p-4 rounded-2xl border border-[#EAE6DF]">
            <div className="h-10 w-10 rounded-full bg-[#005C53]/10 flex items-center justify-center font-bold text-[#005C53] border border-[#005C53]/20 overflow-hidden">
              {listing.owner?.avatar_url ? (
                <img src={listing.owner.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                listing.owner?.name.charAt(0)
              )}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[9px] text-slate-400 font-bold uppercase">Lender</span>
              <h4 className="text-xs font-bold text-slate-800 truncate font-outfit">{listing.owner?.name}</h4>
              <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#D1A153] bg-[#D1A153]/10 px-2 py-0.5 rounded-full mt-1">
                ★ {listing.owner?.lender_score ? Number(listing.owner.lender_score).toFixed(1) : '5.0'} Rating
              </span>
            </div>
          </div>

          {isOwner ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-100 p-4 text-center">
              <p className="text-xs font-bold text-amber-800">You listed this item. Manage listing status from your Lender dashboard.</p>
            </div>
          ) : (
            /* Custom Booking form with premium interactive calendar grid */
            <form onSubmit={handleBookingSubmit} className="space-y-6">
              <div className="space-y-2">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Select Date Window</span>
                
                {/* 7-day timeline booking calendar grid */}
                <div className="grid grid-cols-7 gap-1">
                  {days.map((day, idx) => {
                    const isSelected = startIndex === idx || endIndex === idx;
                    const dateNum = day.getDate();
                    const dayName = day.toLocaleDateString([], { weekday: 'short' }).slice(0, 2);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectDay(idx)}
                        className={`flex flex-col items-center justify-center py-2.5 rounded-xl border text-xs font-bold transition-all ${getDayHighlightClass(idx)}`}
                      >
                        <span className="text-[8px] uppercase tracking-wider font-semibold opacity-60">{dayName}</span>
                        <span className="text-sm mt-0.5">{dateNum}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {bookingError && (
                <div className="rounded-xl bg-red-50 border border-red-100 p-3.5 text-xs text-red-700 font-semibold flex items-start gap-2">
                  <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                  <span>{bookingError}</span>
                </div>
              )}

              {/* Booking Breakdown */}
              {duration > 0 && (
                <div className="bg-[#F6F3EC]/50 border border-[#EAE6DF] rounded-2xl p-4 text-xs space-y-3.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-semibold">Rent Duration</span>
                    <span className="font-bold text-slate-800">{duration} Days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-semibold">Rent Estimate</span>
                    <span className="font-bold text-slate-800">₹{estimatedCost}</span>
                  </div>
                  {requiresDeposit && (
                    <div className="flex justify-between text-[#005C53]">
                      <span className="flex items-center gap-1 font-bold">
                        <Shield size={12} /> Security Deposit
                      </span>
                      <span className="font-bold">₹{estimatedDeposit}</span>
                    </div>
                  )}
                  <div className="border-t border-[#EAE6DF] pt-3 flex justify-between font-black text-sm">
                    <span className="text-slate-800">Total Upfront Cost</span>
                    <span className="text-slate-900">₹{estimatedCost + estimatedDeposit}</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={bookingMutation.isPending}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#005C53] py-3 text-xs font-bold text-white hover:bg-[#004740] shadow transition-colors disabled:opacity-50"
              >
                {bookingMutation.isPending ? 'Requesting...' : 'Submit Request'}
                <Sparkles size={14} />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
