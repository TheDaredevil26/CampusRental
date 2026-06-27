import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App.jsx';
import { ArrowRight, ShieldCheck, Sparkles, BookOpen, Clock, Heart, Users, CheckCircle, TrendingUp } from 'lucide-react';

export default function Landing() {
  const { user } = useAuth();
  
  // Typewriter text cycling state
  const typewriterPhrases = ["Lend to Study Groups.", "Lend to Peers.", "Lend to Friends."];
  const [currentPhraseIdx, setCurrentPhraseIdx] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(100);

  useEffect(() => {
    let timer;
    const currentPhrase = typewriterPhrases[currentPhraseIdx];
    
    if (isDeleting) {
      // Deleting characters
      timer = setTimeout(() => {
        setDisplayedText((prev) => prev.slice(0, -1));
        setTypingSpeed(40);
      }, typingSpeed);
    } else {
      // Typing characters
      timer = setTimeout(() => {
        setDisplayedText((prev) => currentPhrase.slice(0, prev.length + 1));
        setTypingSpeed(100);
      }, typingSpeed);
    }

    // Toggle states on word complete
    if (!isDeleting && displayedText === currentPhrase) {
      timer = setTimeout(() => setIsDeleting(true), 1500); // Wait before delete
    } else if (isDeleting && displayedText === "") {
      setIsDeleting(false);
      setCurrentPhraseIdx((prev) => (prev + 1) % typewriterPhrases.length);
    }

    return () => clearTimeout(timer);
  }, [displayedText, isDeleting, currentPhraseIdx]);

  const featuredItems = [
    { name: 'Sony Alpha DSLR Camera', category: 'Electronics', price: '₹1200/day', image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80' },
    { name: 'TI-84 Graphing Calculator', category: 'Stationery', price: '₹150/day', image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=400&q=80' },
    { name: 'Full HD LED Projector', category: 'Electronics', price: '₹900/day', image: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=400&q=80' }
  ];

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-slate-800 selection:bg-[#8DE4B1] selection:text-slate-900 reveal-in flex flex-col justify-between font-plus-jakarta pb-0">
      
      {/* Fixed top Editorial Navigation Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-[#EAE6DF] bg-white/95 backdrop-blur-md px-6 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-3xl font-black tracking-tight text-slate-900 font-outfit">
              Campus<span className="serif-title italic font-normal text-[#1E5631]">Rent</span>
            </span>
          </div>
          
          <nav className="flex items-center gap-6">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#1E5631] hover:bg-[#143d22] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all"
              >
                Go to Dashboard
                <ArrowRight size={16} />
              </Link>
            ) : (
              <div className="flex items-center gap-4">
                <Link
                  to="/login"
                  className="text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full bg-[#1E5631] hover:bg-[#143d22] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-all"
                >
                  Join CampusRent
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Main Hero & Sections (Adding top padding for fixed nav) */}
      <main className="flex-1 pt-24 space-y-16">
        
        {/* Asymmetrical High-Fidelity Hero Section */}
        <section className="mx-auto max-w-7xl px-6 py-20 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          {/* Left Column: Typography & Badge */}
          <div className="lg:col-span-7 space-y-8 text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F0EDF6] px-4.5 py-1.5 text-xs font-bold text-[#1E5631] border border-[#1E5631]/20 uppercase tracking-widest">
              Exclusive to your Student Network
            </span>
            
            <h1 className="text-6xl sm:text-7xl font-black text-slate-900 leading-none font-outfit tracking-tight">
              Share premium assets, <br />
              <span className="serif-title italic font-normal text-[#1E5631] min-h-[4.5rem] inline-block">
                {displayedText}
                <span className="typewriter-cursor"></span>
              </span>
            </h1>

            <p className="text-xl sm:text-2xl text-slate-600 leading-relaxed max-w-xl font-medium">
              Empowering students through the sharing economy. Earn on underutilized gear or rent textbooks, DSLR cameras, and stationery locally.
            </p>

            <div className="pt-4 flex flex-wrap gap-4">
              {user ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#1E5631] px-8 py-4.5 text-sm font-bold text-white hover:bg-[#143d22] transition-all hover:scale-105 shadow-md"
                >
                  Explore Marketplace
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2.5 rounded-full bg-[#1E5631] px-8 py-4.5 text-sm font-bold text-white hover:bg-[#143d22] transition-all hover:scale-105 shadow-md"
                >
                  Create Free Account
                  <ArrowRight size={18} />
                </Link>
              )}
            </div>
          </div>

          {/* Right Column: Visual Product Cards Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="rounded-3xl border border-[#EAE6DF] bg-white p-3 shadow-sm hover:border-[#1E5631] transition-all duration-300">
                <img src={featuredItems[0].image} alt="" className="aspect-square w-full object-cover rounded-2xl" />
                <div className="p-3 text-left">
                  <span className="text-[10px] uppercase font-bold text-[#1E5631]">{featuredItems[0].category}</span>
                  <h4 className="text-sm font-bold text-slate-900 mt-1 line-clamp-1">{featuredItems[0].name}</h4>
                  <p className="text-xs text-slate-500 font-bold mt-1">{featuredItems[0].price}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-8">
              <div className="rounded-3xl border border-[#EAE6DF] bg-white p-3 shadow-sm hover:border-[#1E5631] transition-all duration-300">
                <img src={featuredItems[1].image} alt="" className="aspect-square w-full object-cover rounded-2xl" />
                <div className="p-3 text-left">
                  <span className="text-[10px] uppercase font-bold text-[#1E5631]">{featuredItems[1].category}</span>
                  <h4 className="text-sm font-bold text-slate-900 mt-1 line-clamp-1">{featuredItems[1].name}</h4>
                  <p className="text-xs text-slate-500 font-bold mt-1">{featuredItems[1].price}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ticker marquee */}
        <section className="bg-white border-y border-[#EAE6DF] py-6 overflow-hidden">
          <div className="animate-marquee gap-8">
            {[...featuredItems, ...featuredItems, ...featuredItems].map((item, idx) => (
              <div key={idx} className="inline-flex items-center gap-3 bg-[#FDFBF7] border border-[#EAE6DF] rounded-full px-6 py-2.5 text-xs font-bold text-slate-700 whitespace-nowrap">
                <img src={item.image} alt="" className="h-6 w-6 rounded-full object-cover border border-[#EAE6DF]" />
                <span>{item.name}</span>
                <span className="text-[#1E5631]">{item.price}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Grid Features & Live Ledger Blocks (Spec 4) */}
        <section className="mx-auto max-w-7xl px-6 py-24 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Left Element: Got Gear Sitting in Your Dorm? */}
          <div className="space-y-8 text-left">
            <h2 className="text-4xl sm:text-5xl font-black text-slate-900 font-outfit tracking-tight">
              Got Gear Sitting <br />in Your Dorm?
            </h2>
            <ul className="space-y-4">
              {[
                "Earn money between classes",
                "Secure payments with escrow",
                "Low-friction listings in minutes",
                "Local pickup or delivery options"
              ].map((bullet, idx) => (
                <li key={idx} className="flex items-center gap-3 text-base sm:text-lg text-slate-700 font-semibold">
                  <CheckCircle size={18} className="text-[#1E5631] flex-shrink-0" />
                  {bullet}
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Link
                to="/create-listing"
                className="inline-flex items-center gap-2 rounded-full bg-[#1E5631] hover:bg-[#143d22] px-8 py-4 text-sm font-bold text-white shadow-md transition-all hover:scale-105"
              >
                List Your Gear
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {/* Right Element: Live Ledger/Metrics Snapshot Dashboard */}
          <div className="space-y-6">
            {/* Card 1: Weekly Payout */}
            <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm flex items-center justify-between text-left hover:border-[#1E5631] transition-all duration-300">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Weekly Payout</span>
                <p className="text-3xl font-black text-slate-900 font-outfit mt-1">$156.40</p>
              </div>
              <span className="inline-flex items-center gap-1 bg-[#8DE4B1]/20 text-[#1E5631] rounded-full px-3 py-1 text-xs font-bold">
                <TrendingUp size={12} />
                +24% this week
              </span>
            </div>

            {/* Card 2: Booking Requests */}
            <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm flex items-center justify-between text-left hover:border-[#1E5631] transition-all duration-300">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Booking Requests</span>
                <p className="text-3xl font-black text-slate-900 font-outfit mt-1">18</p>
              </div>
              <span className="inline-flex items-center bg-amber-50 text-amber-700 rounded-full px-3 py-1 text-xs font-bold border border-amber-100 animate-pulse">
                4 waiting approval
              </span>
            </div>

            {/* Card 3: Top Category */}
            <div className="bg-white border border-[#EAE6DF] rounded-3xl p-6 shadow-sm flex items-center justify-between text-left hover:border-[#1E5631] transition-all duration-300">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Top Category</span>
                <p className="text-3xl font-black text-slate-900 font-outfit mt-1">Tech & Gadgets</p>
              </div>
              <span className="text-xs text-slate-500 font-bold">
                48 active rentals
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Editorial Broad Workspace Footer (Spec 6) */}
      <footer className="border-t border-[#EAE6DF] bg-white py-16 px-6 sm:px-8 mt-16 text-left">
        <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-12 gap-12">
          {/* Logo & Description */}
          <div className="md:col-span-5 space-y-6">
            <span className="text-3xl font-black tracking-tight text-slate-900 font-outfit">
              Campus<span className="serif-title italic font-normal text-[#1E5631]">Rent</span>
            </span>
            
            <p className="text-base sm:text-lg text-slate-600 font-medium leading-relaxed max-w-sm">
              Empowering students through the sharing economy. Built for campus life, locally.
            </p>
            
            <p className="text-xs italic text-slate-400">
              Built for the academic curator.
            </p>

            {/* Capsule badges */}
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="rounded-full border border-[#EAE6DF] bg-[#FDFBF7] px-3.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                University Verified
              </span>
              <span className="rounded-full border border-[#EAE6DF] bg-[#FDFBF7] px-3.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Student Safe
              </span>
              <span className="rounded-full border border-[#EAE6DF] bg-[#FDFBF7] px-3.5 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Escrow Protected
              </span>
            </div>
          </div>

          {/* Minimalist directories index */}
          <div className="md:col-span-7 grid grid-cols-3 gap-6">
            <div className="space-y-4">
              <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Marketplace</h5>
              <ul className="space-y-2 text-xs font-bold text-slate-600">
                <li><Link to="/dashboard" className="hover:text-[#1E5631]">Tech</Link></li>
                <li><Link to="/dashboard" className="hover:text-[#1E5631]">Textbooks</Link></li>
                <li><Link to="/dashboard" className="hover:text-[#1E5631]">Outdoor Gear</Link></li>
                <li><Link to="/dashboard" className="hover:text-[#1E5631]">Dorm Essentials</Link></li>
              </ul>
            </div>

            <div className="space-y-4">
              <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Resources</h5>
              <ul className="space-y-2 text-xs font-bold text-slate-600">
                <li><a href="#" className="hover:text-[#1E5631]">Seller Tips</a></li>
                <li><a href="#" className="hover:text-[#1E5631]">Terms of Service</a></li>
                <li><a href="#" className="hover:text-[#1E5631]">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-[#1E5631]">Guidelines</a></li>
              </ul>
            </div>

            <div className="space-y-4">
              <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Support</h5>
              <ul className="space-y-2 text-xs font-bold text-slate-600">
                <li><a href="#" className="hover:text-[#1E5631]">Help Center</a></li>
                <li><a href="#" className="hover:text-[#1E5631]">Contact Us</a></li>
                <li><a href="#" className="hover:text-[#1E5631]">Report an Issue</a></li>
                <li><a href="#" className="hover:text-[#1E5631]">FAQ</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl border-t border-[#EAE6DF] mt-12 pt-8 flex justify-between items-center text-xs font-bold text-slate-400">
          <div></div>
          <p className="text-right">&copy; 2026 CampusRent. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
