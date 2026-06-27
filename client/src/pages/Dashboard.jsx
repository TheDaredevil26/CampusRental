import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAuth } from '../App.jsx';
import { Search, SlidersHorizontal, Info, ShieldCheck, Tag, Clock, ArrowRight, DollarSign, Plus, Eye, BarChart, XOctagon } from 'lucide-react';
import api from '../api.js';

export default function Dashboard() {
  const { user, mode } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [canHandoffIn, setCanHandoffIn] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const isRentMode = mode === 'rent';

  // Fetch all campus listings
  const { data, isLoading } = useQuery({
    queryKey: ['listings', category, search, canHandoffIn],
    queryFn: async () => {
      if (!user?.college_verified) return { listings: [] };
      const params = {};
      if (category) params.category = category;
      if (search) params.search = search;
      if (canHandoffIn) params.canHandoffIn = canHandoffIn;
      
      const res = await api.get('/listings', { params });
      return res.data;
    },
    enabled: !!user?.college_verified
  });

  // Fetch ledger transactions for lender mode metrics
  const { data: ledgerData } = useQuery({
    queryKey: ['my-ledger'],
    queryFn: async () => {
      const res = await api.get('/ledger');
      return res.data.transactions;
    },
    enabled: !!user?.college_verified && !isRentMode
  });

  // Close/Pause listing mutation
  const closeListingMutation = useMutation({
    mutationFn: async (id) => {
      const res = await api.patch(`/listings/${id}/close`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['listings']);
      alert('Listing status successfully updated to PAUSED.');
    },
    onError: (err) => {
      alert(err.response?.data?.error || 'Failed to terminate listing. There may be active rentals bound.');
    }
  });

  const categories = [
    { value: '', label: 'All Items' },
    { value: 'heavy_electronics', label: 'Heavy Electronics (Deposit)' },
    { value: 'light_electronics', label: 'Light Electronics' },
    { value: 'stationery', label: 'Stationery' },
    { value: 'miscellaneous', label: 'Miscellaneous' }
  ];

  if (!user?.college_verified) {
    return (
      <div className="mx-auto max-w-2xl text-center py-20 px-4 reveal-in">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D1A153]/15 text-[#D1A153] mb-6">
          <Info size={32} />
        </div>
        <h2 className="text-3xl font-black text-slate-900 tracking-tight font-outfit">Identity Verification Required</h2>
        <p className="mt-4 text-slate-600 leading-relaxed font-medium">
          To browse and rent items on the platform, you must link your college email address. This ensures all users sharing items belong to the same trusted campus.
        </p>
        <div className="mt-8">
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-full bg-[#005C53] px-6 py-3.5 font-bold text-white hover:bg-[#004740] shadow-md transition-colors"
          >
            Verify College Email
            <ShieldCheck size={18} />
          </Link>
        </div>
      </div>
    );
  }

  const listings = data?.listings || [];

  // Filter listings for Lender Mode
  const lenderListings = listings.filter((l) => l.owner_id === user.id);
  // Filter active marketplace listings for Rent Mode (exclude items user owns or items already rented)
  const rentListings = listings.filter((l) => l.owner_id !== user.id && l.status === 'active');

  // Lend Mode calculations
  const totalEarned = (ledgerData || [])
    .filter((tx) => tx.payee_id === user.id && tx.status === 'COMPLETED')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  const pendingEscrow = (ledgerData || [])
    .filter((tx) => tx.payee_id === user.id && tx.status === 'ESCROW_HELD')
    .reduce((sum, tx) => sum + Number(tx.amount), 0);

  return (
    <div className="space-y-8 reveal-in">
      {/* Subheader Title */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-[#EAE6DF] text-left">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight font-outfit">
            {isRentMode ? 'Campus Marketplace' : 'Lender Workspace'}
          </h1>
          <p className="text-sm text-slate-500 font-semibold mt-1 flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-[#005C53]" />
            Sharing for: <span className="font-bold text-slate-800">{user?.institution?.name}</span>
          </p>
        </div>
        <div>
          {isRentMode ? (
            <span className="text-sm font-bold text-[#005C53] bg-[#8DE4B1]/20 px-3.5 py-1.5 rounded-full border border-[#8DE4B1]/40 uppercase tracking-wider">
              Renting Context Active
            </span>
          ) : (
            <Link
              to="/create-listing"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1E5631] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#143d22] shadow transition-colors"
            >
              <Plus size={16} />
              List New Item
            </Link>
          )}
        </div>
      </div>

      {/* --- RENT MODE (TAKER VIEW) --- */}
      {isRentMode && (
        <div className="space-y-8">
          {/* Search and Filters */}
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  placeholder="What are you looking to borrow today?"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3.5 pl-10 pr-4 text-sm font-semibold text-slate-800 placeholder-slate-400 focus:border-[#005C53] focus:ring-1 focus:ring-[#005C53] focus:outline-none transition-all"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 rounded-2xl border border-[#EAE6DF] bg-white px-5 text-sm font-bold transition-all ${showFilters ? 'text-[#005C53] border-[#005C53]/50 bg-[#8DE4B1]/10' : 'text-slate-600 hover:bg-[#F6F3EC]'}`}
              >
                <SlidersHorizontal size={16} />
                Filters
              </button>
            </div>

            {/* Micro-interactive category tabs */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              {categories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setCategory(cat.value)}
                  className={`rounded-full px-4.5 py-2 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all border ${
                    category === cat.value
                      ? 'bg-[#005C53] text-white border-[#005C53] shadow-sm'
                      : 'bg-white text-slate-600 border-[#EAE6DF] hover:border-slate-400 hover:text-slate-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {showFilters && (
              <div className="rounded-2xl border border-[#EAE6DF] bg-[#F6F3EC]/50 p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Maximum Handoff Window (Hours)
                  </label>
                  <div className="flex items-center gap-4 mt-2">
                    <input
                      type="range"
                      min="1"
                      max="48"
                      value={canHandoffIn || 24}
                      onChange={(e) => setCanHandoffIn(e.target.value)}
                      className="flex-1 accent-[#005C53]"
                    />
                    <span className="text-sm font-bold text-slate-700 min-w-16">
                      {canHandoffIn ? `${canHandoffIn} hrs` : 'Any time'}
                    </span>
                    {canHandoffIn && (
                      <button 
                        onClick={() => setCanHandoffIn('')}
                        className="text-xs text-red-600 font-bold hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Grid Marketplace */}
          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-80 animate-pulse rounded-3xl bg-white border border-[#EAE6DF]"></div>
              ))}
            </div>
          ) : rentListings.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-[#EAE6DF]">
              <p className="text-slate-400 font-medium">No items available in the marketplace right now.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {rentListings.map((listing) => (
                <Link
                  key={listing.id}
                  to={`/listing/${listing.id}`}
                  className="group block rounded-3xl bg-white border border-[#EAE6DF] shadow-sm overflow-hidden hover:border-[#005C53] transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="aspect-video w-full bg-[#F6F3EC] overflow-hidden relative border-b border-[#EAE6DF]">
                    {listing.photos && listing.photos.length > 0 ? (
                      <img
                        src={listing.photos[0]}
                        alt={listing.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400 font-bold text-xs uppercase">
                        No image
                      </div>
                    )}
                    <span className="absolute top-3 right-3 rounded-full bg-white/90 backdrop-blur-md px-2.5 py-1 text-xs font-bold text-[#005C53] uppercase border border-[#EAE6DF]">
                      {listing.category.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#005C53] transition-colors font-outfit line-clamp-1">
                        {listing.title}
                      </h3>
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {listing.description || 'No description provided.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#EAE6DF] pt-4">
                      <div>
                        <span className="text-xs text-slate-400 uppercase font-bold">Price</span>
                        <div className="text-base font-black text-slate-900 mt-0.5">
                          ₹{listing.rent_price} <span className="text-xs font-bold text-slate-400">/ {listing.rent_unit === 'per_hour' ? 'hr' : 'day'}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-400 uppercase font-bold">Lender Trust</span>
                        <div className="inline-flex items-center gap-1 text-xs font-bold text-[#D1A153] bg-[#D1A153]/10 px-2 py-0.5 rounded-full mt-0.5">
                          ★ {listing.owner?.lender_score ? Number(listing.owner.lender_score).toFixed(1) : '5.0'}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- LEND MODE (LENDER WORKSPACE) --- */}
      {!isRentMode && (
        <div className="space-y-8">
          {/* Analytics Snapshot Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6 text-left">
            <div className="bg-white border border-[#EAE6DF] rounded-3xl p-5 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Listings</span>
              <p className="text-3xl font-black text-slate-900 font-outfit">{lenderListings.length}</p>
            </div>
            <div className="bg-white border border-[#EAE6DF] rounded-3xl p-5 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Items Active</span>
              <p className="text-3xl font-black text-slate-900 font-outfit">
                {lenderListings.filter((l) => l.status === 'active').length}
              </p>
            </div>
            <div className="bg-white border border-[#EAE6DF] rounded-3xl p-5 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Lent Earnings</span>
              <p className="text-3xl font-black text-[#1E5631] font-outfit">₹{totalEarned}</p>
            </div>
            <div className="bg-white border border-[#EAE6DF] rounded-3xl p-5 shadow-sm space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Held in Escrow</span>
              <p className="text-3xl font-black text-[#D1A153] font-outfit">₹{pendingEscrow}</p>
            </div>
          </div>

          {/* List and Escrow Tracker */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 text-left">
            {/* Left list table */}
            <div className="lg:col-span-8 space-y-4">
              <h3 className="text-lg font-bold text-slate-900 font-outfit">My Active Listings</h3>
              
              {lenderListings.length === 0 ? (
                <div className="text-center py-16 bg-white border border-[#EAE6DF] rounded-3xl">
                  <p className="text-xs text-slate-400">You haven't listed any items yet.</p>
                  <Link
                    to="/create-listing"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1E5631] hover:underline mt-2"
                  >
                    Create your first post <ArrowRight size={12} />
                  </Link>
                </div>
              ) : (
                <div className="bg-white border border-[#EAE6DF] rounded-3xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#F6F3EC] border-b border-[#EAE6DF] uppercase text-xs font-bold text-slate-500">
                        <tr>
                          <th className="p-4">Item</th>
                          <th className="p-4">Rate</th>
                          <th className="p-4">Status</th>
                          <th className="p-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EAE6DF]">
                        {lenderListings.map((listing) => (
                          <tr key={listing.id} className="hover:bg-[#FDFBF7]/40 transition-colors">
                            <td className="p-4 font-bold text-slate-800">{listing.title}</td>
                            <td className="p-4 text-slate-600">₹{listing.rent_price} / {listing.rent_unit === 'per_hour' ? 'hr' : 'day'}</td>
                            <td className="p-4">
                              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                                listing.status === 'active' ? 'bg-[#8DE4B1]/20 text-[#1E5631]' : 'bg-amber-100 text-amber-700'
                              }`}>
                                {listing.status}
                              </span>
                            </td>
                            <td className="p-4 text-right flex items-center justify-end gap-3.5">
                              <Link
                                to={`/listing/${listing.id}`}
                                className="inline-flex items-center gap-1 font-bold text-[#1E5631] hover:underline"
                              >
                                View <Eye size={14} />
                              </Link>
                              {listing.status === 'active' && (
                                <button
                                  onClick={() => closeListingMutation.mutate(listing.id)}
                                  disabled={closeListingMutation.isPending}
                                  className="inline-flex items-center gap-0.5 text-xs font-bold text-red-600 hover:text-red-800 disabled:opacity-50"
                                >
                                  Close
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Escrow ledger tracker */}
            <div className="lg:col-span-4 space-y-4">
              <h3 className="text-lg font-bold text-slate-900 font-outfit">Escrow Ledger Tracker</h3>
              
              <div className="bg-white border border-[#EAE6DF] rounded-3xl p-5 shadow-sm space-y-3 max-h-96 overflow-y-auto">
                {(ledgerData || []).filter((tx) => tx.payee_id === user.id).length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">No payout transactions recorded.</p>
                ) : (
                  (ledgerData || [])
                    .filter((tx) => tx.payee_id === user.id)
                    .map((tx) => (
                      <div key={tx.id} className="rounded-2xl border border-[#EAE6DF] p-3 text-sm bg-[#FDFBF7] flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-800 capitalize">{tx.type.replace('_', ' ')}</span>
                          <span className="block text-xs text-slate-400 mt-0.5">ID: {tx.id.slice(0, 8)}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-black text-slate-900">₹{tx.amount}</span>
                          <span className={`block text-xs font-bold uppercase mt-0.5 ${
                            tx.status === 'COMPLETED' ? 'text-[#1E5631]' : 'text-[#D1A153]'
                          }`}>
                            {tx.status}
                          </span>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
