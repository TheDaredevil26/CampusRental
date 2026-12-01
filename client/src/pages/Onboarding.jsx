import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../App.jsx';
import { ShieldCheck, ArrowRight, Sparkles, GraduationCap } from 'lucide-react';
import api from '../api.js';

export default function Onboarding() {
  const { user, fetchUser } = useAuth();
  const navigate = useNavigate();
  
  const [name, setName] = useState(user?.name || '');
  const [gradYear, setGradYear] = useState(user?.grad_year || '2028');
  const [institutionId, setInstitutionId] = useState('');
  const [institutions, setInstitutions] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadCampuses = async () => {
      try {
        const res = await api.get('/auth/institutions');
        setInstitutions(res.data.institutions || []);
        if (user?.institution_id) {
          setInstitutionId(user.institution_id);
        } else if (res.data.institutions && res.data.institutions.length > 0) {
          setInstitutionId(res.data.institutions[0].id);
        }
      } catch (err) {
        console.error('Failed to load whitelisted campuses:', err);
      }
    };
    if (user) {
      loadCampuses();
    }
  }, [user]);

  // If already completed onboarding, redirect to dashboard
  if (user && user.profile_completed) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name || !gradYear || !institutionId) {
      setError('Please fill in all details.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await api.post('/auth/complete-onboarding', {
        name,
        gradYear: parseInt(gradYear),
        institutionId
      });
      await fetchUser(); // Refresh local auth context
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to complete profile onboarding.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FDFBF7] items-center justify-center p-8 sm:p-12 md:p-16 reveal-in font-plus-jakarta">
      <div className="w-full max-w-lg bg-white border border-[#EAE6DF] rounded-3xl p-8 sm:p-10 shadow-sm space-y-8 text-left">
        
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1 bg-[#8DE4B1]/20 text-[#1E5631] rounded-full px-3 py-1 text-xs font-bold border border-[#8DE4B1]/40 uppercase tracking-wider">
            Step 2: Profile Setup
          </span>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight font-outfit">
            Complete your <span className="serif-title italic font-normal text-[#1E5631]">Campus Identity</span>
          </h2>
          <p className="text-sm text-slate-500 font-semibold leading-relaxed">
            Welcome to the CampusRent network! To unlock dorm listings, renting capabilities, and payouts, please verify your details below.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-100 p-4 text-sm text-red-700 font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Full Name</label>
            <input
              type="text"
              required
              placeholder="Your college name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1.5 text-sm text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Graduation Year */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Graduation Year</label>
            <input
              type="number"
              required
              placeholder="2028"
              value={gradYear}
              onChange={(e) => setGradYear(e.target.value)}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1.5 text-sm text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Institution Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Select Verified Campus</label>
            <select
              value={institutionId}
              disabled={!!user?.institution_id}
              onChange={(e) => setInstitutionId(e.target.value)}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1.5 text-sm text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all disabled:bg-[#F6F3EC] disabled:text-slate-600"
            >
              {institutions.length === 0 ? (
                <option value="">No campuses found</option>
              ) : (
                institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} ({inst.email_domain})
                  </option>
                ))
              )}
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1E5631] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#143d22] transition-all shadow disabled:opacity-50 mt-4"
          >
            {saving ? 'Saving Identity...' : 'Finish Setup & Enter'}
            <ArrowRight size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
