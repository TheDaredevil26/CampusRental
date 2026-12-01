import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../App.jsx';
import { Clock, ShieldAlert, Award, Star, ArrowRight, ShieldCheck, CheckCircle2, QrCode, Mail, Phone, AlertCircle } from 'lucide-react';
import api from '../api.js';

export default function RentalDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [disputeComment, setDisputeComment] = useState('');
  const [handoffTokenInput, setHandoffTokenInput] = useState('');
  const [returnTokenInput, setReturnTokenInput] = useState('');
  const [reviewScore, setReviewScore] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [error, setError] = useState('');

  // Fetch rental details
  const { data: rental, isLoading, error: fetchError } = useQuery({
    queryKey: ['rental', id],
    queryFn: async () => {
      const res = await api.get(`/rentals/${id}`);
      return res.data.rental;
    },
    refetchInterval: 5000
  });

  // Handoff scanning mutation
  const handoffMutation = useMutation({
    mutationFn: async (handoffQrToken) => {
      const res = await api.post(`/rentals/${id}/handoff`, { handoffQrToken });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Handoff scan failed.');
    }
  });

  // Confirm rental request
  const confirmMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch(`/rentals/${id}/confirm`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to confirm request.');
    }
  });

  // Reject rental request
  const rejectMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch(`/rentals/${id}/reject`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to reject request.');
    }
  });

  // Cancel rental request
  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await api.patch(`/rentals/${id}/cancel`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to cancel request.');
    }
  });

  // Initiate return
  const initiateReturnMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/rentals/${id}/return`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to initiate return.');
    }
  });

  // Complete return scanner
  const completeReturnMutation = useMutation({
    mutationFn: async (returnQrToken) => {
      const res = await api.post(`/rentals/${id}/complete`, { returnQrToken });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Return scan failed.');
    }
  });

  // Dispute mutation
  const disputeMutation = useMutation({
    mutationFn: async (comment) => {
      const res = await api.post(`/rentals/${id}/dispute`, { comment });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to file dispute.');
    }
  });

  // Resolve dispute amicably mutation
  const resolveAmicableMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/rentals/${id}/resolve-amicable`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
      alert('Dispute resolved amicably and transaction closed.');
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to resolve dispute.');
    }
  });

  // Review mutation
  const reviewMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await api.post('/reviews', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['rental', id]);
      alert('Review submitted successfully!');
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to submit review.');
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center bg-[#FDFBF7]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-[#005C53] border-gray-200"></div>
      </div>
    );
  }

  if (fetchError || !rental) {
    return (
      <div className="text-center py-20 bg-white border border-[#EAE6DF] rounded-3xl">
        <p className="text-red-700 font-semibold">Rental details not found.</p>
        <Link to="/my-rentals" className="text-[#005C53] font-bold hover:underline mt-4 inline-block">Back to Dashboard</Link>
      </div>
    );
  }

  const isTaker = user?.id === rental.taker_id;
  const isLender = user?.id === rental.lender_id;

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    reviewMutation.mutate({
      rentalId: id,
      score: reviewScore,
      comment: reviewComment
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 reveal-in">
      {/* Timeline stages & controls */}
      <div className="lg:col-span-8 space-y-6">
        <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-[#EAE6DF] text-left">
            <div>
              <span className="text-[9px] text-slate-400 font-bold uppercase">Rental State</span>
              <h2 className="text-2xl font-black text-slate-900 capitalize font-outfit mt-1">
                {rental.status.replace('_', ' ')}
              </h2>
            </div>
            {rental.deposit_amount > 0 && (
              <div className="text-right">
                <span className="text-[9px] text-slate-400 font-bold uppercase">Escrow Deposit</span>
                <p className="text-sm font-bold text-[#005C53] mt-1">
                  {rental.status === 'closed' || rental.status === 'resolved' 
                    ? 'Released to Taker' 
                    : rental.status === 'disputed' 
                    ? 'Held in Dispute' 
                    : rental.status === 'active' || rental.status === 'return_pending' || rental.status === 'completed'
                    ? 'Held in Escrow'
                    : 'Awaiting Handoff'}
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-100 p-4 text-xs text-red-700 font-semibold text-left">
              {error}
            </div>
          )}

          {/* Stepper flows */}
          <div className="py-2 text-left">
            
            {/* 0. REQUESTED STATE - Approvals */}
            {rental.status === 'requested' && (
              <div className="space-y-6 bg-[#F6F3EC]/50 border border-[#EAE6DF] rounded-3xl p-6">
                <div className="flex justify-between items-center pb-3 border-b border-[#EAE6DF]">
                  <span className="inline-flex items-center rounded-full bg-[#D1A153]/15 px-2.5 py-0.5 text-xs font-bold text-[#D1A153] uppercase tracking-wider">
                    Booking Requested
                  </span>
                </div>
                {isLender ? (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-600 font-medium">
                      A classmate has requested to rent this item. Review the request details on the sidebar and confirm or reject.
                    </p>
                    <div className="flex gap-4">
                      <button
                        onClick={() => rejectMutation.mutate()}
                        disabled={rejectMutation.isPending || confirmMutation.isPending}
                        className="rounded-full border border-[#EAE6DF] bg-white px-5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 transition-all disabled:opacity-50"
                      >
                        {rejectMutation.isPending ? 'Rejecting...' : 'Reject'}
                      </button>
                      <button
                        onClick={() => confirmMutation.mutate()}
                        disabled={rejectMutation.isPending || confirmMutation.isPending}
                        className="rounded-full bg-[#1E5631] px-5 py-2 text-xs font-bold text-white hover:bg-[#143d22] shadow transition-all disabled:opacity-50"
                      >
                        {confirmMutation.isPending ? 'Confirming...' : 'Confirm Request'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-600 font-medium">
                      Your requested booking has been submitted. Awaiting confirmation from the lender. You can cancel before it gets approved.
                    </p>
                    <button
                      onClick={() => cancelMutation.mutate()}
                      disabled={cancelMutation.isPending}
                      className="rounded-full border border-[#EAE6DF] bg-white px-5 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 transition-all disabled:opacity-50"
                    >
                      {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Request'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 1. CONFIRMED STATE - Handoff */}
            {rental.status === 'confirmed' && (
              <div className="space-y-6 bg-[#005C53]/5 border border-[#005C53]/20 rounded-3xl p-6">
                <div className="flex justify-between items-center pb-3 border-b border-[#EAE6DF]">
                  <span className="inline-flex items-center rounded-full bg-[#005C53]/10 px-2.5 py-0.5 text-xs font-bold text-[#005C53] uppercase tracking-wider">
                    Handoff Meetup
                  </span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase">
                    {isTaker ? 'Taker Action' : 'Lender Action'}
                  </span>
                </div>

                {isTaker ? (
                  <div className="space-y-4 text-center">
                    <p className="text-xs text-slate-600 font-medium max-w-md mx-auto">
                      Meet the lender in person. Show them this QR code. The lender will scan it using their dashboard to mark the handoff.
                    </p>
                    <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl bg-white text-slate-800 shadow-sm border border-[#EAE6DF] p-2">
                      <QrCode size={120} />
                    </div>
                    <div className="bg-[#F6F3EC] border border-[#EAE6DF] p-2.5 rounded-xl text-[10px] font-mono inline-block text-slate-500">
                      Token: {rental.handoff_qr_token}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 text-center">
                    <p className="text-xs text-slate-600 font-medium max-w-md mx-auto">
                      Meet the taker, verify their college email suffix, inspect the item in person, and scan their handoff QR code.
                    </p>
                    
                    <div className="mx-auto max-w-xs border border-dashed border-[#1E5631]/40 bg-[#F6F3EC]/50 p-6 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center gap-3">
                      <div className="absolute inset-3 border border-[#1E5631]/10 rounded-xl animate-pulse"></div>
                      <QrCode className="text-[#1E5631]/60 animate-pulse" size={60} />
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Handoff Scanner Active</span>
                    </div>

                    <input
                      type="text"
                      placeholder="Enter taker's handoff QR token"
                      value={handoffTokenInput}
                      onChange={(e) => setHandoffTokenInput(e.target.value)}
                      className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-2.5 px-3 text-xs font-mono text-slate-800 focus:border-[#1E5631] focus:outline-none"
                    />

                    <button
                      onClick={() => handoffMutation.mutate(handoffTokenInput.trim())}
                      disabled={!handoffTokenInput.trim() || handoffMutation.isPending}
                      className="w-full rounded-full bg-[#1E5631] py-3 text-xs font-bold text-white hover:bg-[#143d22] shadow transition-colors disabled:opacity-50"
                    >
                      {handoffMutation.isPending ? 'Verifying...' : 'Verify Handoff Token'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 2. ACTIVE STATE - Return trigger */}
            {rental.status === 'active' && (
              <div className="text-center py-8 space-y-4 bg-white border border-[#EAE6DF] rounded-3xl p-6">
                {isTaker ? (
                  <>
                    <p className="text-xs text-slate-600 font-medium max-w-md mx-auto">
                      The rental is active. When you are ready to return the item to the lender, click the button below to initiate return meetup.
                    </p>
                    <button
                      onClick={() => initiateReturnMutation.mutate()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#005C53] px-6 py-3 text-xs font-bold text-white hover:bg-[#004740] shadow transition-colors"
                    >
                      Initiate Return Handoff
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-400 font-medium">
                    The rental is active. Awaiting taker to initiate return handoff.
                  </p>
                )}
              </div>
            )}

            {/* 3. RETURN_PENDING STATE - Return scanning */}
            {rental.status === 'return_pending' && (
              <div className="space-y-6 bg-cyan-50 border border-cyan-100 rounded-3xl p-6">
                <div className="flex justify-between items-center pb-3 border-b border-cyan-200/50">
                  <span className="inline-flex items-center rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-bold text-cyan-700 uppercase tracking-wider">
                    Return Meeting
                  </span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase">
                    {isTaker ? 'Taker Action' : 'Lender Action'}
                  </span>
                </div>

                {isTaker ? (
                  <div className="space-y-4 text-center">
                    <p className="text-xs text-slate-600 font-medium max-w-md mx-auto">
                      Meet the lender to return the item. Show them this return QR code on your screen. The lender will scan it to verify and release your deposit.
                    </p>
                    <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl bg-white text-slate-800 shadow-sm border border-[#EAE6DF] p-2">
                      <QrCode size={120} />
                    </div>
                    <div className="bg-[#F6F3EC] border border-[#EAE6DF] p-2.5 rounded-xl text-[10px] font-mono inline-block text-slate-500">
                      Token: {rental.return_qr_token}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 text-center">
                    <p className="text-xs text-slate-600 font-medium max-w-md mx-auto">
                      Meet the taker, verify that the item returned has no damages, and scan their return QR code below.
                    </p>
                    
                    <div className="mx-auto max-w-xs border border-dashed border-cyan-500/40 bg-cyan-50/50 p-6 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center gap-3">
                      <div className="absolute inset-3 border border-cyan-500/10 rounded-xl animate-pulse"></div>
                      <QrCode className="text-cyan-600/60 animate-pulse" size={60} />
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Return Scanner Active</span>
                    </div>

                    <input
                      type="text"
                      placeholder="Enter taker's return QR token"
                      value={returnTokenInput}
                      onChange={(e) => setReturnTokenInput(e.target.value)}
                      className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-2.5 px-3 text-xs font-mono text-slate-800 focus:border-cyan-700 focus:outline-none"
                    />

                    <button
                      onClick={() => completeReturnMutation.mutate(returnTokenInput.trim())}
                      disabled={!returnTokenInput.trim() || completeReturnMutation.isPending}
                      className="w-full rounded-full bg-cyan-700 py-3 text-xs font-bold text-white hover:bg-cyan-800 shadow transition-colors disabled:opacity-50"
                    >
                      {completeReturnMutation.isPending ? 'Verifying...' : 'Verify Return Token'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 4. COMPLETED STATE - Dispute window */}
            {rental.status === 'completed' && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-amber-50 border border-amber-100 p-5 flex gap-3">
                  <Clock className="text-amber-600 flex-shrink-0" size={24} />
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">2-Hour Dispute Window Active</h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      The item was returned. The security deposit is held in escrow for 2 hours before auto-releasing. If there is damage, missing parts, or any other issue, file a dispute below.
                    </p>
                  </div>
                </div>

                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (disputeComment) disputeMutation.mutate(disputeComment);
                  }}
                  className="space-y-3 bg-[#F6F3EC]/50 p-5 rounded-2xl border border-[#EAE6DF]"
                >
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">File a Dispute</label>
                  <textarea
                    rows="2"
                    placeholder="Provide details about the damage or missing parts..."
                    value={disputeComment}
                    onChange={(e) => setDisputeComment(e.target.value)}
                    className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-2.5 px-3 text-xs text-slate-800 focus:border-red-500 focus:ring-1 focus:ring-red-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-red-50 border border-red-100 px-5 py-2 text-xs font-bold text-red-600 hover:bg-red-100 transition-all self-end"
                  >
                    File Dispute
                  </button>
                </form>
              </div>
            )}

            {/* 4.5. DISPUTED STATE - Contacts and resolve */}
            {rental.status === 'disputed' && (
              <div className="space-y-4 bg-red-50 border border-red-100 rounded-3xl p-6">
                <div className="flex gap-3">
                  <ShieldAlert className="text-red-600 flex-shrink-0" size={24} />
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 font-outfit">Dispute Under Investigation</h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      A dispute has been raised regarding the return condition of this item. Use the contact details below to communicate directly and resolve the issue.
                    </p>
                  </div>
                </div>

                <div className="bg-[#FDFBF7] p-4 rounded-2xl border border-[#EAE6DF] space-y-3">
                  <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Counterparty Contact Info</h5>
                  {isTaker ? (
                    <div className="text-xs space-y-2">
                      <p><span className="text-slate-400 font-bold uppercase text-[9px] block">Lender Name:</span> <span className="font-bold text-slate-800">{rental.lender?.name}</span></p>
                      <p><span className="text-slate-400 font-bold uppercase text-[9px] block">College Email:</span> <span className="font-mono text-[#005C53] font-semibold">{rental.lender?.college_email || 'N/A'}</span></p>
                      <p><span className="text-slate-400 font-bold uppercase text-[9px] block">Personal Email:</span> <span className="font-mono text-[#005C53] font-semibold">{rental.lender?.personal_email}</span></p>
                    </div>
                  ) : (
                    <div className="text-xs space-y-2">
                      <p><span className="text-slate-400 font-bold uppercase text-[9px] block">Taker Name:</span> <span className="font-bold text-slate-800">{rental.taker?.name}</span></p>
                      <p><span className="text-slate-400 font-bold uppercase text-[9px] block">College Email:</span> <span className="font-mono text-[#005C53] font-semibold">{rental.taker?.college_email || 'N/A'}</span></p>
                      <p><span className="text-slate-400 font-bold uppercase text-[9px] block">Personal Email:</span> <span className="font-mono text-[#005C53] font-semibold">{rental.taker?.personal_email}</span></p>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EAE6DF] flex flex-col gap-2">
                  <p className="text-[10px] text-slate-400">
                    If you have resolved the issue amicably (e.g. damages paid offline or item returned intact), you can close the dispute below.
                  </p>
                  <button
                    onClick={() => resolveAmicableMutation.mutate()}
                    disabled={resolveAmicableMutation.isPending}
                    className="w-full rounded-full bg-[#005C53] py-3 text-xs font-bold text-white hover:bg-[#004740] shadow transition-colors disabled:opacity-50"
                  >
                    {resolveAmicableMutation.isPending ? 'Resolving...' : 'Resolve Dispute Amicably (Clear Dispute)'}
                  </button>
                </div>
              </div>
            )}

            {/* 5. CLOSED / RESOLVED STATE - Reviews */}
            {(rental.status === 'closed' || rental.status === 'resolved') && (
              <div className="space-y-6">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-5 flex gap-3">
                  <CheckCircle2 className="text-emerald-600 flex-shrink-0" size={24} />
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Rental Finalized & Closed</h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Transactions have been settled. Review submissions are now unlocked. Share your feedback below.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleReviewSubmit} className="bg-[#F6F3EC]/50 p-5 rounded-2xl border border-[#EAE6DF] space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Submit Peer Review</h4>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        onClick={() => setReviewScore(score)}
                        className={`p-2.5 rounded-xl border transition-colors ${reviewScore === score ? 'bg-[#005C53] text-white border-[#005C53]' : 'bg-white text-slate-400 hover:text-slate-900 border-[#EAE6DF]'}`}
                      >
                        <Star size={16} fill={reviewScore >= score ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows="2"
                    placeholder="Add feedback about your peer sharing experience..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-2.5 px-3 text-xs text-slate-800 focus:border-[#005C53] focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={reviewMutation.isPending}
                    className="rounded-full bg-[#005C53] px-6 py-2 text-xs font-bold text-white hover:bg-[#004740] shadow transition-colors disabled:opacity-50"
                  >
                    Submit Review
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Item info, pricing ledger */}
      <div className="lg:col-span-4 space-y-6">
        <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm space-y-6 text-left">
          <div>
            <span className="text-[9px] text-slate-400 font-bold uppercase">Rental Asset</span>
            <h4 className="text-lg font-bold text-slate-900 font-outfit mt-1">{rental.listing?.title}</h4>
            <div className="aspect-video w-full bg-[#F6F3EC] rounded-2xl mt-3 overflow-hidden border border-[#EAE6DF]">
              {rental.listing?.photos && rental.listing.photos.length > 0 && (
                <img src={rental.listing.photos[0]} alt="" className="h-full w-full object-cover" />
              )}
            </div>
          </div>

          <div className="border-t border-[#EAE6DF] pt-4 space-y-3">
            <h3 className="text-[9px] text-slate-400 font-bold uppercase">Ledger Details</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Rent amount:</span>
                <span className="font-bold text-slate-800">₹{rental.rent_amount}</span>
              </div>
              {rental.deposit_amount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Security deposit:</span>
                  <span className="font-bold text-slate-800">₹{rental.deposit_amount}</span>
                </div>
              )}
              {rental.penalty_amount > 0 && (
                <div className="flex justify-between text-red-600 font-bold">
                  <span>Penalty amount:</span>
                  <span>₹{rental.penalty_amount}</span>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-[#EAE6DF] pt-4 space-y-3">
            <h3 className="text-[9px] text-slate-400 font-bold uppercase">Counterparty</h3>
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-[#005C53]/15 flex items-center justify-center font-bold text-[#005C53] border border-[#005C53]/20 text-xs">
                {isTaker ? rental.lender?.name.charAt(0) : rental.taker?.name.charAt(0)}
              </div>
              <div>
                <h5 className="text-xs font-bold text-slate-900 font-outfit">
                  {isTaker ? rental.lender?.name : rental.taker?.name}
                </h5>
                <span className="text-[9px] text-[#D1A153] bg-[#D1A153]/10 px-2.5 py-0.5 rounded-full inline-block mt-1 font-bold">
                  ★ {isTaker 
                    ? (rental.lender?.lender_score ? Number(rental.lender.lender_score).toFixed(1) : '5.0') 
                    : (rental.taker?.taker_score ? Number(rental.taker.taker_score).toFixed(1) : '5.0')} Rating
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
