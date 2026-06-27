import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Image, Clock, DollarSign, Calendar, Sparkles, HelpCircle, Upload, X, Check } from 'lucide-react';
import api from '../api.js';

export default function CreateListing() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState('');

  // Upload simulation state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'light_electronics',
    declaredValue: '',
    rentPrice: '',
    rentUnit: 'per_day',
    availabilityFrom: new Date().toISOString().split('T')[0],
    availabilityTo: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    canHandoffIn: '1',
    constraints: '',
    photoUrl: ''
  });

  const mutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        ...data,
        declaredValue: parseFloat(data.declaredValue),
        rentPrice: parseFloat(data.rentPrice),
        photos: data.photoUrl ? [data.photoUrl] : []
      };
      const res = await api.post('/listings', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['listings']);
      navigate('/dashboard');
    },
    onError: (err) => {
      setError(err.response?.data?.error || 'Failed to create listing. Please verify inputs.');
    }
  });

  const handleSimulatedUpload = () => {
    setIsUploading(true);
    setUploadProgress(0);
    setError('');

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsUploading(false);
          // Set a realistic sample photo matching category
          const categoryPhotos = {
            heavy_electronics: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80',
            light_electronics: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=400&q=80',
            stationery: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=400&q=80',
            miscellaneous: 'https://images.unsplash.com/photo-1595231712426-63e4da2267f7?auto=format&fit=crop&w=400&q=80'
          };
          setFormData((f) => ({
            ...f,
            photoUrl: categoryPhotos[f.category] || categoryPhotos.miscellaneous
          }));
          return 100;
        }
        return prev + 20;
      });
    }, 150);
  };

  const handleRemovePhoto = () => {
    setFormData((f) => ({ ...f, photoUrl: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.declaredValue || !formData.rentPrice) {
      setError('Please fill in all required fields.');
      return;
    }

    if (new Date(formData.availabilityFrom) >= new Date(formData.availabilityTo)) {
      setError('Availability start date must be before end date.');
      return;
    }

    mutation.mutate(formData);
  };

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 reveal-in">
      <div className="pb-4 border-b border-[#EAE6DF]">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight font-outfit">Post a New Item</h1>
        <p className="text-xs text-slate-500 font-semibold mt-1">Rent out your idle assets to verified classmates on campus.</p>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-100 p-4 text-xs text-red-700 font-semibold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 bg-white border border-[#EAE6DF] rounded-3xl p-8 shadow-sm">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Title */}
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Item Title *</label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g. Sony Alpha DSLR Camera"
              value={formData.title}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Description */}
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Description</label>
            <textarea
              name="description"
              rows="3"
              placeholder="Provide information about the item condition, host hostel, and return expectations..."
              value={formData.description}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            ></textarea>
          </div>

          {/* Category */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            >
              <option value="heavy_electronics">Heavy Electronics</option>
              <option value="light_electronics">Light Electronics</option>
              <option value="stationery">Stationery</option>
              <option value="miscellaneous">Miscellaneous</option>
            </select>
          </div>

          {/* Declared Value */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              Declared Value (₹) *
              <span className="inline-block relative group cursor-help text-slate-400 hover:text-slate-700">
                <HelpCircle size={12} />
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[9px] p-2 rounded-lg w-44 hidden group-hover:block z-50">
                  Drives security deposit calculation for high-value items.
                </span>
              </span>
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-xs">₹</span>
              <input
                type="number"
                name="declaredValue"
                required
                placeholder="2500"
                value={formData.declaredValue}
                onChange={handleChange}
                className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 pl-8 pr-3 text-xs text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Rent Price */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Rent Price (₹) *</label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-xs">₹</span>
              <input
                type="number"
                name="rentPrice"
                required
                placeholder="100"
                value={formData.rentPrice}
                onChange={handleChange}
                className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 pl-8 pr-3 text-xs text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Rent Unit */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Rent Unit</label>
            <select
              name="rentUnit"
              value={formData.rentUnit}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            >
              <option value="per_day">Per Day</option>
              <option value="per_hour">Per Hour</option>
            </select>
          </div>

          {/* Availability From */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Available From</label>
            <input
              type="date"
              name="availabilityFrom"
              value={formData.availabilityFrom}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Availability To */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Available To</label>
            <input
              type="date"
              name="availabilityTo"
              value={formData.availabilityTo}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Handoff Urgency */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Can Hand Off Within (Hours)</label>
            <input
              type="number"
              name="canHandoffIn"
              value={formData.canHandoffIn}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Constraints */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Pickup Constraints</label>
            <input
              type="text"
              name="constraints"
              placeholder="e.g. Hostel A pickup, return before 9 PM"
              value={formData.constraints}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-xs text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Drag & Drop simulated image field */}
          <div className="sm:col-span-2 space-y-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Product Images</label>
            
            {formData.photoUrl ? (
              /* Image Thumbnail Matrix */
              <div className="relative h-44 w-full sm:w-64 rounded-3xl overflow-hidden border border-[#EAE6DF] bg-[#F6F3EC] p-2 group">
                <img src={formData.photoUrl} alt="" className="h-full w-full object-cover rounded-2xl" />
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="absolute top-4 right-4 rounded-full bg-slate-900/80 text-white p-1.5 hover:bg-red-600 transition-colors shadow-sm"
                >
                  <X size={14} />
                </button>
                <div className="absolute bottom-4 left-4 bg-emerald-600/90 text-white rounded-full px-2.5 py-0.5 text-[9px] font-bold flex items-center gap-1">
                  <Check size={10} /> Image Attached
                </div>
              </div>
            ) : (
              /* Tactile Drag and Drop area */
              <div 
                onClick={handleSimulatedUpload}
                className="border-2 border-dashed border-[#EAE6DF] hover:border-[#1E5631]/60 bg-[#FDFBF7] rounded-3xl p-8 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-3 relative overflow-hidden"
              >
                {isUploading ? (
                  <div className="space-y-2 w-full max-w-xs">
                    <span className="text-xs text-[#1E5631] font-bold">Uploading item photo...</span>
                    <div className="h-2 w-full bg-[#EAE6DF] rounded-full overflow-hidden">
                      <div className="h-full bg-[#1E5631] transition-all duration-150" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                  </div>
                ) : (
                  <>
                    <Upload className="text-[#1E5631]" size={36} />
                    <div>
                      <p className="text-xs font-bold text-slate-800">Drag your item images here, or browse files</p>
                      <p className="text-[10px] text-slate-400 mt-1">Supports PNG, JPG (Simulated instant upload)</p>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#EAE6DF] flex gap-4 justify-end">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="rounded-full border border-[#EAE6DF] bg-transparent px-6 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending || isUploading}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1E5631] px-6 py-2.5 text-xs font-bold text-white shadow-md hover:bg-[#143d22] transition-colors disabled:opacity-50"
          >
            {mutation.isPending ? 'Publishing...' : 'Publish Item'}
            <Sparkles size={14} />
          </button>
        </div>
      </form>
    </div>
  );
}
