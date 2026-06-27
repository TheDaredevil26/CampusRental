import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Image, Clock, DollarSign, Calendar, Sparkles, HelpCircle, Upload, X, Check } from 'lucide-react';
import api from '../api.js';

export default function CreateListing() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [error, setError] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'light_electronics',
    declaredValue: '',
    rentPrice: '',
    rentUnit: 'per_day',
    availabilityFrom: new Date().toISOString().split('T')[0],
    availabilityTo: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    canHandoffIn: '24',
    constraints: ''
  });

  const isHeavyElectronicsInvalid = formData.category === 'heavy_electronics' && parseFloat(formData.declaredValue || 0) < 5000;

  const mutation = useMutation({
    mutationFn: async (fd) => {
      const res = await api.post('/listings', fd, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!['image/png', 'image/jpeg', 'image/jpg'].includes(file.type)) {
        setError('Only .png, .jpg, and .jpeg files are accepted.');
        return;
      }
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file));
      setError('');
    }
  };

  const handleRemovePhoto = () => {
    setSelectedFile(null);
    setImagePreview('');
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title || !formData.declaredValue || !formData.rentPrice) {
      setError('Please fill in all required fields.');
      return;
    }

    if (isHeavyElectronicsInvalid) {
      setError('Submission Blocked: Heavy Electronics category requires a declared value of at least ₹5,000.');
      return;
    }

    if (new Date(formData.availabilityFrom) >= new Date(formData.availabilityTo)) {
      setError('Availability start date must be before end date.');
      return;
    }

    // Build FormData
    const fd = new FormData();
    fd.append('title', formData.title);
    fd.append('description', formData.description);
    fd.append('category', formData.category);
    fd.append('declaredValue', formData.declaredValue);
    fd.append('rentPrice', formData.rentPrice);
    fd.append('rentUnit', formData.rentUnit);
    fd.append('availabilityFrom', formData.availabilityFrom);
    fd.append('availabilityTo', formData.availabilityTo);
    fd.append('canHandoffIn', formData.canHandoffIn);
    fd.append('constraints', formData.constraints);
    if (selectedFile) {
      fd.append('photos', selectedFile);
    }

    mutation.mutate(fd);
  };

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 reveal-in">
      <div className="pb-4 border-b border-[#EAE6DF] text-left">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight font-outfit">Post a New Item</h1>
        <p className="text-sm text-slate-500 font-semibold mt-1">Rent out your idle assets to verified classmates on campus.</p>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-100 p-4 text-sm text-red-700 font-semibold text-left">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 bg-white border border-[#EAE6DF] rounded-3xl p-8 shadow-sm">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Title */}
          <div className="sm:col-span-2 text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Item Title *</label>
            <input
              type="text"
              name="title"
              required
              placeholder="e.g. Sony Alpha DSLR Camera"
              value={formData.title}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Description */}
          <div className="sm:col-span-2 text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Description</label>
            <textarea
              name="description"
              rows="3"
              placeholder="Provide information about the item condition, host hostel, and return expectations..."
              value={formData.description}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            ></textarea>
          </div>

          {/* Category Dropdown */}
          <div className="text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            >
              <option value="heavy_electronics">Heavy Electronics</option>
              <option value="light_electronics">Light Electronics</option>
              <option value="stationery">Stationery</option>
              <option value="miscellaneous">Miscellaneous</option>
            </select>
          </div>

          {/* Declared Value */}
          <div className="text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              Declared Value (₹) *
              <span className="inline-block relative group cursor-help text-slate-400 hover:text-slate-700">
                <HelpCircle size={14} />
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs p-2 rounded-lg w-44 hidden group-hover:block z-50">
                  Drives security deposit calculation. Values &gt;= ₹5,000 required for Heavy Electronics.
                </span>
              </span>
            </label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-sm">₹</span>
              <input
                type="number"
                name="declaredValue"
                required
                placeholder="2500"
                value={formData.declaredValue}
                onChange={handleChange}
                className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 pl-8 pr-3 text-sm text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
              />
            </div>
            {isHeavyElectronicsInvalid && (
              <p className="text-xs font-bold text-red-600 mt-1.5 animate-pulse">
                ⚠️ Declared value must be at least ₹5,000 for Heavy Electronics category.
              </p>
            )}
          </div>

          {/* Rent Price */}
          <div className="text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Rent Price (₹) *</label>
            <div className="relative mt-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-sm">₹</span>
              <input
                type="number"
                name="rentPrice"
                required
                placeholder="100"
                value={formData.rentPrice}
                onChange={handleChange}
                className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 pl-8 pr-3 text-sm text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Rent Unit */}
          <div className="text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Rent Unit</label>
            <select
              name="rentUnit"
              value={formData.rentUnit}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            >
              <option value="per_day">Per Day</option>
              <option value="per_hour">Per Hour</option>
            </select>
          </div>

          {/* Handoff Urgency */}
          <div className="text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Can Hand Off Within (Hours)</label>
            <input
              type="number"
              name="canHandoffIn"
              value={formData.canHandoffIn}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Availability From */}
          <div className="text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Available From</label>
            <input
              type="date"
              name="availabilityFrom"
              value={formData.availabilityFrom}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Availability To */}
          <div className="text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Available To</label>
            <input
              type="date"
              name="availabilityTo"
              value={formData.availabilityTo}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Constraints */}
          <div className="text-left sm:col-span-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Pickup Constraints</label>
            <input
              type="text"
              name="constraints"
              placeholder="e.g. Hostel A pickup, return before 9 PM"
              value={formData.constraints}
              onChange={handleChange}
              className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 px-4 mt-1 text-sm text-slate-800 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
            />
          </div>

          {/* Native File Upload Area */}
          <div className="sm:col-span-2 space-y-2 text-left">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Product Image *</label>
            
            <input
              type="file"
              ref={fileInputRef}
              accept="image/png, image/jpeg, image/jpg"
              onChange={handleFileChange}
              className="hidden"
            />

            {imagePreview ? (
              <div className="relative h-44 w-full sm:w-64 rounded-3xl overflow-hidden border border-[#EAE6DF] bg-[#F6F3EC] p-2">
                <img src={imagePreview} alt="Preview" className="h-full w-full object-cover rounded-2xl" />
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  className="absolute top-4 right-4 rounded-full bg-slate-900/80 text-white p-1.5 hover:bg-red-600 transition-colors shadow-sm animate-fade-in"
                >
                  <X size={14} />
                </button>
                <div className="absolute bottom-4 left-4 bg-emerald-600/90 text-white rounded-full px-2.5 py-0.5 text-xs font-bold flex items-center gap-1">
                  <Check size={10} /> Image Attached
                </div>
              </div>
            ) : (
              <div 
                onClick={triggerFileSelect}
                className="border-2 border-dashed border-[#EAE6DF] hover:border-[#1E5631]/60 bg-[#FDFBF7] rounded-3xl p-8 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-3"
              >
                <Upload className="text-[#1E5631]" size={36} />
                <div>
                  <p className="text-sm font-bold text-slate-800">Click to select genuine photo, or drag here</p>
                  <p className="text-xs text-slate-400 mt-1">Accepts PNG, JPG, and JPEG file types (Max 5MB)</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#EAE6DF] flex gap-4 justify-end">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="rounded-full border border-[#EAE6DF] bg-transparent px-6 py-2.5 text-sm font-bold text-slate-500 hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={mutation.isPending || isHeavyElectronicsInvalid}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1E5631] px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-[#143d22] transition-colors disabled:opacity-50"
          >
            {mutation.isPending ? 'Publishing...' : 'Publish Item'}
            <Sparkles size={14} />
          </button>
        </div>
      </form>
    </div>
  );
}
