import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../App.jsx';
import { ShieldCheck, Mail, GraduationCap, Star, Award, History, Info, Check } from 'lucide-react';
import api from '../api.js';

// Premium SVG radial progress score ring component
const TrustRing = ({ score = 5.0, label, color = '#005C53' }) => {
  const rating = Number(score) || 5.0;
  const percentage = (rating / 5) * 100;
  const radius = 50;
  const stroke = 8;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-white border border-[#EAE6DF] rounded-3xl shadow-sm space-y-3">
      <div className="relative flex items-center justify-center">
        <svg
          height={radius * 2}
          width={radius * 2}
          className="transform -rotate-90"
        >
          {/* Background Ring */}
          <circle
            stroke="#F6F3EC"
            fill="transparent"
            strokeWidth={stroke}
            r={normalizedRadius}
            cx={radius}
            cy={radius}
          />
          {/* Progress Ring */}
          <circle
            stroke={color}
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={circumference + ' ' + circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <span className="absolute text-lg font-black text-slate-900 font-outfit">
          {rating.toFixed(2)}
        </span>
      </div>
      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">{label}</span>
    </div>
  );
};

export default function Profile() {
  const { user, fetchUser } = useAuth();
  const [collegeEmail, setCollegeEmail] = useState('');
  const [verificationError, setVerificationError] = useState('');
  const [verificationSuccess, setVerificationSuccess] = useState('');

  // Fetch reviews for the user
  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['my-reviews', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const res = await api.get(`/reviews/user/${user.id}`);
      return res.data.reviews;
    },
    enabled: !!user?.id
  });

  // Fetch transactions history for the user
  const { data: ledgerData, isLoading: ledgerLoading } = useQuery({
    queryKey: ['my-ledger'],
    queryFn: async () => {
      const res = await api.get('/ledger');
      return res.data.transactions;
    }
  });

  // Verify college email mutation
  const verifyMutation = useMutation({
    mutationFn: async (email) => {
      const res = await api.post('/auth/verify-college', { collegeEmail: email });
      return res.data;
    },
    onSuccess: () => {
      setVerificationSuccess('College credentials linked! Account active.');
      setVerificationError('');
      fetchUser();
    },
    onError: (err) => {
      setVerificationError(err.response?.data?.error || 'Verification failed. Suffix must be .edu or .ac.in.');
      setVerificationSuccess('');
    }
  });

  const handleVerify = (e) => {
    e.preventDefault();
    if (!collegeEmail) return;
    verifyMutation.mutate(collegeEmail);
  };

  const reviews = reviewsData || [];
  const transactions = ledgerData || [];

  return (
    <div className="space-y-8 reveal-in">
      <div className="pb-4 border-b border-[#EAE6DF]">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight font-outfit">My Campus Identity</h1>
        <p className="text-xs text-slate-500 font-semibold mt-1">Verify college suffixes, monitor peer trust scores, and track payouts.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Verification details */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm space-y-6 text-left">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Student Profile</h3>

            <div className="space-y-4">
              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Name</span>
                <p className="text-base font-bold text-slate-800 font-outfit">{user?.name}</p>
              </div>

              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Bypass Email</span>
                <p className="text-xs text-slate-600 font-mono font-semibold">{user?.personal_email}</p>
              </div>

              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Graduation Year</span>
                <p className="text-xs text-slate-700 font-bold flex items-center gap-1.5 mt-0.5">
                  <GraduationCap size={16} className="text-[#005C53]" />
                  Class of {user?.grad_year}
                </p>
              </div>
            </div>

            {/* Email Suffix Verification */}
            <div className="border-t border-[#EAE6DF] pt-4 space-y-4">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Institution Verification</h4>

              {user?.college_verified ? (
                <div className="rounded-2xl bg-[#8DE4B1]/10 border border-[#8DE4B1]/40 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-[#1E5631] font-bold text-xs uppercase">
                    <ShieldCheck size={16} /> Verified Campus Student
                  </div>
                  <p className="text-[10px] text-slate-500">
                    College Email: <span className="font-mono text-slate-800 font-semibold">{user.college_email}</span>
                  </p>
                  <p className="text-[10px] text-slate-600 font-bold">
                    Campus: {user.institution?.name}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleVerify} className="space-y-3">
                  <p className="text-xs text-slate-500 font-medium">
                    Link your campus email (e.g. name@college.edu) to authenticate institutional enrollment and unlock item sharing.
                  </p>
                  
                  {verificationError && (
                    <div className="rounded-2xl bg-red-50 border border-red-100 p-3 text-xs text-red-700 font-semibold">
                      {verificationError}
                    </div>
                  )}
                  {verificationSuccess && (
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-700 font-semibold">
                      {verificationSuccess}
                    </div>
                  )}

                  <div className="relative mt-1">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <Mail size={14} />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="student@iitb.ac.in"
                      value={collegeEmail}
                      onChange={(e) => setCollegeEmail(e.target.value)}
                      className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-2.5 pl-9 pr-3 text-xs text-slate-800 focus:border-[#005C53] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={verifyMutation.isPending}
                    className="w-full rounded-full bg-[#005C53] py-2.5 text-xs font-bold text-white hover:bg-[#004740] shadow transition-colors disabled:opacity-50"
                  >
                    {verifyMutation.isPending ? 'Verifying...' : 'Link College Email'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Scores & Ledger */}
        <div className="lg:col-span-8 space-y-6">
          {/* Radial Trust rings gauges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <TrustRing score={user?.lender_score} label="Lender Trust Rating" color="#1E5631" />
            <TrustRing score={user?.taker_score} label="Taker Trust Rating" color="#005C53" />
          </div>

          {/* Ledger History List */}
          <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm space-y-4 text-left">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <History size={14} className="text-[#005C53]" /> Transaction History Ledger
            </h3>
            
            <div className="max-h-60 overflow-y-auto space-y-3">
              {ledgerLoading ? (
                <p className="text-xs text-slate-400">Loading ledger data...</p>
              ) : transactions.length === 0 ? (
                <p className="text-xs text-slate-400">No transaction records found.</p>
              ) : (
                transactions.map((tx) => (
                  <div key={tx.id} className="rounded-2xl border border-[#EAE6DF] bg-[#FDFBF7] p-4 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-slate-800 capitalize">{tx.type.replace('_', ' ')}</span>
                      <p className="text-slate-400 text-[10px] mt-1">Rental ID: {tx.rental_id.slice(0, 8)}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-slate-900">₹{tx.amount}</span>
                      <span className={`block text-[9px] font-bold uppercase mt-0.5 ${
                        tx.status === 'COMPLETED' || tx.status === 'ESCROW_RELEASED' 
                          ? 'text-[#1E5631]' 
                          : tx.status === 'ESCROW_HELD' 
                          ? 'text-[#005C53]' 
                          : 'text-[#D1A153]'
                      }`}>
                        {tx.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Peer reviews history list */}
          <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm space-y-4 text-left">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Lender & Taker Reviews</h3>

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-400">No peer reviews received yet.</p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="border-b border-[#EAE6DF] pb-4 last:border-0 last:pb-0">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <div className="h-6 w-6 rounded-full bg-[#F6F3EC] text-[9px] flex items-center justify-center text-slate-600 font-bold border border-[#EAE6DF]">
                          {r.reviewer?.name.charAt(0)}
                        </div>
                        <span className="text-xs font-bold text-slate-800">{r.reviewer?.name}</span>
                        <span className="text-[9px] bg-[#F6F3EC] px-2 py-0.5 rounded-full text-slate-500 font-bold capitalize">{r.role}</span>
                      </div>
                      <span className="text-xs font-bold text-[#D1A153]">★ {r.score}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 italic leading-relaxed">"{r.comment || 'No comment provided.'}"</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
