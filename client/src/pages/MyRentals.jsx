import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, CheckCircle, XCircle, ArrowRight, ShieldAlert, Award } from 'lucide-react';
import api from '../api.js';
import { useAuth } from '../App.jsx';

export default function MyRentals() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('taker'); // 'taker' or 'lender'
  const queryClient = useQueryClient();

  // Fetch my rentals
  const { data: rentalsData, isLoading } = useQuery({
    queryKey: ['my-rentals'],
    queryFn: async () => {
      const res = await api.get('/rentals');
      return res.data.rentals;
    }
  });

  const confirmMutation = useMutation({
    mutationFn: async (id) => {
      await api.patch(`/rentals/${id}/confirm`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['my-rentals']);
    }
  });

  const rejectMutation = useMutation({
    mutationFn: async (id) => {
      await api.patch(`/rentals/${id}/reject`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['my-rentals']);
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async (id) => {
      await api.patch(`/rentals/${id}/cancel`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['my-rentals']);
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center bg-[#FDFBF7]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-[#005C53] border-gray-200"></div>
      </div>
    );
  }

  const rentals = rentalsData || [];
  const filteredRentals = rentals.filter((r) => 
    activeTab === 'taker' ? r.taker_id === user?.id : r.lender_id === user?.id
  );

  const getStatusBadge = (status) => {
    const styles = {
      requested: 'bg-[#D1A153]/15 text-[#D1A153] border-[#D1A153]/30',
      confirmed: 'bg-[#005C53]/15 text-[#005C53] border-[#005C53]/30',
      active: 'bg-[#8DE4B1]/20 text-[#1E5631] border-[#8DE4B1]/40',
      return_pending: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      completed: 'bg-teal-50 text-teal-700 border-teal-200',
      closed: 'bg-slate-100 text-slate-500 border-slate-200',
      disputed: 'bg-red-50 text-red-700 border-red-200',
      resolved: 'bg-violet-50 text-violet-700 border-violet-200',
      rejected: 'bg-rose-50 text-rose-700 border-rose-200',
      cancelled: 'bg-gray-100 text-gray-500 border-gray-200'
    };

    return (
      <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${styles[status] || 'bg-slate-100 text-slate-500'}`}>
        {status.replace('_', ' ')}
      </span>
    );
  };

  return (
    <div className="space-y-8 reveal-in">
      <div className="pb-4 border-b border-[#EAE6DF] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight font-outfit">Rentals Dashboard</h1>
          <p className="text-xs text-slate-500 font-semibold mt-1">Manage requested, confirmed, and completed campus rentals.</p>
        </div>

        {/* Tab switcher */}
        <div className="flex rounded-full bg-[#F6F3EC] p-0.5 border border-[#EAE6DF] self-start">
          <button
            onClick={() => setActiveTab('taker')}
            className={`rounded-full px-5 py-2 text-xs font-bold transition-all ${
              activeTab === 'taker' ? 'bg-[#005C53] text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Items I Rented
          </button>
          <button
            onClick={() => setActiveTab('lender')}
            className={`rounded-full px-5 py-2 text-xs font-bold transition-all ${
              activeTab === 'lender' ? 'bg-[#1E5631] text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Items I Lent
          </button>
        </div>
      </div>

      {filteredRentals.length === 0 ? (
        <div className="text-center py-20 bg-white border border-[#EAE6DF] rounded-3xl space-y-4">
          <p className="text-slate-500 font-medium">No rentals found in this category.</p>
          <Link to="/dashboard" className="inline-flex items-center gap-1 text-xs font-bold text-[#005C53] hover:underline">
            Go browse catalog <ArrowRight size={12} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredRentals.map((rental) => (
            <div
              key={rental.id}
              className="rounded-3xl bg-white border border-[#EAE6DF] p-6 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="flex gap-4 items-start">
                <div className="h-16 w-16 bg-[#F6F3EC] rounded-2xl border border-[#EAE6DF] overflow-hidden flex-shrink-0">
                  {rental.listing?.photos && rental.listing.photos.length > 0 ? (
                    <img src={rental.listing.photos[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-[10px] text-slate-400 font-bold uppercase">
                      No Photo
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 text-left">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-slate-900 truncate font-outfit">
                      {rental.listing?.title}
                    </h3>
                    {getStatusBadge(rental.status)}
                  </div>
                  <p className="text-[10px] text-slate-500 font-semibold mt-1">
                    Timeline: {new Date(rental.requested_from).toLocaleDateString()} - {new Date(rental.requested_to).toLocaleDateString()}
                  </p>
                  <p className="text-xs text-slate-800 font-bold mt-1">
                    Cost: ₹{rental.rent_amount} {rental.deposit_amount > 0 && `(+ ₹${rental.deposit_amount} security deposit)`}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-between border-t border-[#EAE6DF] pt-4">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-full bg-[#005C53]/10 flex items-center justify-center text-[10px] font-bold text-[#005C53] overflow-hidden border border-[#005C53]/20">
                    {activeTab === 'taker' ? (
                      rental.lender?.avatar_url ? <img src={rental.lender.avatar_url} alt="" className="h-full w-full object-cover" /> : rental.lender?.name.charAt(0)
                    ) : (
                      rental.taker?.avatar_url ? <img src={rental.taker.avatar_url} alt="" className="h-full w-full object-cover" /> : rental.taker?.name.charAt(0)
                    )}
                  </div>
                  <span className="text-xs text-slate-600 font-bold">
                    {activeTab === 'taker' ? `Lender: ${rental.lender?.name}` : `Taker: ${rental.taker?.name}`}
                  </span>
                </div>

                <div className="flex gap-2">
                  {/* Lender requested actions */}
                  {activeTab === 'lender' && rental.status === 'requested' && (
                    <>
                      <button
                        onClick={() => rejectMutation.mutate(rental.id)}
                        className="rounded-full bg-red-50 border border-red-100 px-3.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100 transition-colors"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => confirmMutation.mutate(rental.id)}
                        className="rounded-full bg-[#1E5631] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#143d22] shadow transition-colors"
                      >
                        Confirm
                      </button>
                    </>
                  )}

                  {/* Taker requested actions */}
                  {activeTab === 'taker' && rental.status === 'requested' && (
                    <button
                      onClick={() => cancelMutation.mutate(rental.id)}
                      className="rounded-full bg-slate-100 border border-[#EAE6DF] px-3.5 py-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors"
                    >
                      Cancel
                    </button>
                  )}

                  <Link
                    to={`/rental/${rental.id}`}
                    className="inline-flex items-center gap-1 rounded-full border border-[#EAE6DF] px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F3EC] hover:text-slate-900 transition-colors bg-white shadow-sm"
                  >
                    View Status
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
