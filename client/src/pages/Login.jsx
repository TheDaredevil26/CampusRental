import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../App.jsx';
import { ShieldCheck, Sparkles, User, GraduationCap, ArrowRight, Quote } from 'lucide-react';
import api from '../api.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Auth view mode: 'login' or 'register'
  const [authTab, setAuthTab] = useState('login');

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [gradYear, setGradYear] = useState('2028');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  const from = location.state?.from?.pathname || '/dashboard';

  const testimonials = [
    { text: "Renting a Sony camera from my hostel wingmate for a weekend trip was incredibly smooth. Escrow release took seconds!", author: "Aditya, IIT Bombay", rating: "5.0 ★" },
    { text: "I listed my TI graphing calculator that was lying in my drawer. Made ₹1200 in the first week of semesters.", author: "Neha, Stanford", rating: "4.9 ★" },
    { text: "SSE notifications instantly alerted me when my return request was confirmed. The custom timeline makes booking so transparent.", author: "David, MIT", rating: "5.0 ★" }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const handleDevAuthSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Please provide an email address.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // In dev mode, we register and login via the dev-login endpoint
      // Register just passes all parameters, login can pass defaults if needed
      const res = await api.post('/auth/dev-login', { 
        email, 
        name: name || email.split('@')[0], 
        gradYear: authTab === 'register' ? gradYear : '2028' 
      });
      login(res.data.user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#FDFBF7] reveal-in font-plus-jakarta">
      {/* Left Panel: Testimony banner */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#1E5631] text-white p-16 flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 h-96 w-96 rounded-full bg-white/5 blur-[100px] pointer-events-none"></div>
        
        <div>
          <span className="text-xl font-bold tracking-tight text-white font-outfit">
            Campus<span className="serif-title italic font-normal text-[#8DE4B1]">Rent</span>
          </span>
        </div>

        <div className="space-y-6 max-w-lg text-left">
          <Quote size={40} className="text-[#8DE4B1]/40" />
          <div className="min-h-36 flex items-center">
            <p className="text-2xl font-semibold leading-relaxed serif-title italic transition-all duration-500">
              "{testimonials[activeTestimonial].text}"
            </p>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <div>
              <h5 className="font-bold text-white text-sm">{testimonials[activeTestimonial].author}</h5>
              <p className="text-xs text-[#8DE4B1] font-semibold mt-0.5">Verified Student</p>
            </div>
            <span className="inline-flex items-center bg-white/10 rounded-full px-3 py-1 text-xs font-bold text-[#8DE4B1]">
              {testimonials[activeTestimonial].rating}
            </span>
          </div>
        </div>

        <div className="text-xs text-[#8DE4B1]/60 text-left">
          &copy; 2026 CampusRent. Built for trust and peer safety.
        </div>
      </div>

      {/* Right Panel: Auth Switcher Card */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 md:p-16">
        <div className="w-full max-w-md space-y-8 bg-white border border-[#EAE6DF] rounded-3xl p-8 shadow-sm">
          
          <div className="text-left space-y-2">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight font-outfit">
              Welcome to <span className="serif-title italic font-normal text-[#1E5631]">CampusRent</span>
            </h2>
            <p className="text-xs text-slate-500 font-semibold">
              Log in to search listings, verify suffixes, and schedule handoffs.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-100 p-4 text-xs text-red-700 font-semibold text-left">
              {error}
            </div>
          )}

          {/* Tab Switcher Indicator */}
          <div className="relative flex rounded-full bg-[#F6F3EC] p-1 border border-[#EAE6DF] w-full">
            <div 
              className="absolute top-1 bottom-1 rounded-full bg-[#1E5631] transition-all duration-300 shadow-sm"
              style={{
                left: authTab === 'login' ? '4px' : '50%',
                right: authTab === 'login' ? '50%' : '4px'
              }}
            ></div>
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`relative z-10 w-1/2 rounded-full py-2 text-xs font-bold text-center transition-colors focus:outline-none ${authTab === 'login' ? 'text-white' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`relative z-10 w-1/2 rounded-full py-2 text-xs font-bold text-center transition-colors focus:outline-none ${authTab === 'register' ? 'text-white' : 'text-slate-500 hover:text-slate-800'}`}
            >
              Register
            </button>
          </div>

          <div className="space-y-6">
            {/* Google Login Redirect */}
            <a
              href="/api/auth/google"
              className="flex w-full items-center justify-center gap-3 rounded-full bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow hover:bg-slate-800 transition-colors"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
              </svg>
              Continue with Google Account
            </a>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-[#EAE6DF]"></div>
              <span className="flex-shrink mx-4 text-[9px] uppercase tracking-wider text-slate-400 font-bold">Or Dev Bypass</span>
              <div className="flex-grow border-t border-[#EAE6DF]"></div>
            </div>

            {/* Dev Login Form */}
            <form className="space-y-4 text-left" onSubmit={handleDevAuthSubmit}>
              <div>
                <label htmlFor="email" className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  Email Address
                </label>
                <div className="relative mt-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <User size={12} />
                  </span>
                  <input
                    id="email"
                    type="email"
                    required
                    placeholder="student@iitb.ac.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="name" className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  Full Name
                </label>
                <div className="relative mt-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Sparkles size={12} />
                  </span>
                  <input
                    id="name"
                    type="text"
                    required
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Show Grad Year input only in Register State */}
              {authTab === 'register' && (
                <div className="fade-in">
                  <label htmlFor="gradYear" className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                    Graduation Year
                  </label>
                  <div className="relative mt-1">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                      <GraduationCap size={12} />
                    </span>
                    <input
                      id="gradYear"
                      type="number"
                      placeholder="2028"
                      value={gradYear}
                      onChange={(e) => setGradYear(e.target.value)}
                      className="block w-full rounded-2xl border border-[#EAE6DF] bg-white py-3 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-[#1E5631] focus:ring-1 focus:ring-[#1E5631] focus:outline-none transition-all"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1E5631] px-4 py-3 text-xs font-bold text-white shadow hover:bg-[#143d22] focus:outline-none transition-all disabled:opacity-50"
              >
                {isSubmitting ? 'Authenticating...' : authTab === 'login' ? 'Sign In Bypass' : 'Register Account'}
                <ArrowRight size={12} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
