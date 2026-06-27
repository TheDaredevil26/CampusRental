import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App.jsx';
import { ArrowRight, ShieldCheck, Sparkles, BookOpen, Clock, Heart, Users } from 'lucide-react';

export default function Landing() {
  const { user } = useAuth();

  const featuredItems = [
    { name: 'Sony Alpha DSLR Camera', category: 'Electronics', price: '₹1200/day', image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=400&q=80' },
    { name: 'TI-84 Graphing Calculator', category: 'Stationery', price: '₹150/day', image: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=400&q=80' },
    { name: 'Full HD LED Projector', category: 'Electronics', price: '₹900/day', image: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=400&q=80' },
    { name: 'Hostel Kettle & Heater', category: 'Appliances', price: '₹100/day', image: 'https://images.unsplash.com/photo-1595231712426-63e4da2267f7?auto=format&fit=crop&w=400&q=80' }
  ];

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-slate-800 selection:bg-[#8DE4B1] selection:text-slate-900 reveal-in">
      {/* Editorial Header */}
      <header className="border-b border-[#EAE6DF] bg-white px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black tracking-tight text-slate-900 font-outfit">
              Campus<span className="serif-title italic font-normal text-[#005C53]">Rental</span>
            </span>
          </div>
          <div>
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#005C53] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#004740] transition-colors"
              >
                Go to Dashboard
                <ArrowRight size={14} />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#005C53] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#004740] transition-colors"
              >
                Enter Platform
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left column */}
        <div className="lg:col-span-7 space-y-6 text-left">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8DE4B1]/20 px-3 py-1 text-xs font-bold text-[#005C53] uppercase tracking-wider">
            <Sparkles size={12} /> Peer sharing on Campus
          </span>
          <h1 className="text-5xl sm:text-6xl font-black text-slate-900 leading-none font-outfit">
            Rent college essentials from <span className="serif-title italic font-normal text-[#005C53]">classmates.</span>
          </h1>
          <p className="text-lg text-slate-600 font-medium leading-relaxed max-w-xl">
            A trusted marketplace built exclusively for verified students. Share cameras, calculators, kettles, and books with zero hassle, instant handoff, and escrow protection.
          </p>

          <div className="pt-4 flex flex-wrap gap-4">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-full bg-[#005C53] px-7 py-4 font-bold text-white hover:bg-[#004740] transition-all hover:scale-105 shadow-md"
              >
                Browse Catalog
                <ArrowRight size={18} />
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#005C53] px-7 py-4 font-bold text-white hover:bg-[#004740] transition-all hover:scale-105 shadow-md"
              >
                Get Started Now
                <ArrowRight size={18} />
              </Link>
            )}
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center rounded-full border border-[#EAE6DF] bg-white px-7 py-4 font-bold text-slate-700 hover:bg-[#F6F3EC] transition-colors"
            >
              How it works
            </a>
          </div>
        </div>

        {/* Right column: Dynamic Grid */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <div className="space-y-4">
            <div className="rounded-3xl overflow-hidden shadow-sm border border-[#EAE6DF] bg-white p-2">
              <img src={featuredItems[0].image} alt="" className="aspect-square w-full object-cover rounded-2xl" />
              <div className="p-3">
                <span className="text-[10px] uppercase font-bold text-[#005C53]">{featuredItems[0].category}</span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">{featuredItems[0].name}</h4>
                <p className="text-xs text-slate-500 font-bold mt-1">{featuredItems[0].price}</p>
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden shadow-sm border border-[#EAE6DF] bg-white p-2 translate-x-4">
              <img src={featuredItems[1].image} alt="" className="aspect-square w-full object-cover rounded-2xl" />
              <div className="p-3">
                <span className="text-[10px] uppercase font-bold text-[#005C53]">{featuredItems[1].category}</span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">{featuredItems[1].name}</h4>
                <p className="text-xs text-slate-500 font-bold mt-1">{featuredItems[1].price}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-8">
            <div className="rounded-3xl overflow-hidden shadow-sm border border-[#EAE6DF] bg-white p-2">
              <img src={featuredItems[2].image} alt="" className="aspect-square w-full object-cover rounded-2xl" />
              <div className="p-3">
                <span className="text-[10px] uppercase font-bold text-[#005C53]">{featuredItems[2].category}</span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">{featuredItems[2].name}</h4>
                <p className="text-xs text-slate-500 font-bold mt-1">{featuredItems[2].price}</p>
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden shadow-sm border border-[#EAE6DF] bg-white p-2 -translate-x-4">
              <img src={featuredItems[3].image} alt="" className="aspect-square w-full object-cover rounded-2xl" />
              <div className="p-3">
                <span className="text-[10px] uppercase font-bold text-[#005C53]">{featuredItems[3].category}</span>
                <h4 className="text-xs font-bold text-slate-900 mt-0.5 line-clamp-1">{featuredItems[3].name}</h4>
                <p className="text-xs text-slate-500 font-bold mt-1">{featuredItems[3].price}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Horizontal Ticker Section */}
      <section className="bg-white border-y border-[#EAE6DF] py-6 overflow-hidden">
        <div className="animate-marquee gap-8">
          {[...featuredItems, ...featuredItems, ...featuredItems].map((item, idx) => (
            <div key={idx} className="inline-flex items-center gap-3 bg-[#FDFBF7] border border-[#EAE6DF] rounded-full px-5 py-2 text-xs font-bold text-slate-700 whitespace-nowrap">
              <img src={item.image} alt="" className="h-6 w-6 rounded-full object-cover border border-[#EAE6DF]" />
              <span>{item.name}</span>
              <span className="text-[#005C53]">{item.price}</span>
            </div>
          ))}
        </div>
      </section>

      {/* How it Works Stepper */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 text-center space-y-12">
        <div className="space-y-4 max-w-2xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 font-outfit">How sharing works on Campus</h2>
          <p className="text-sm text-slate-600">We make the item transition secure, locked, and completely real-time.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="glass-panel p-8 rounded-3xl text-left border border-[#EAE6DF] relative overflow-hidden group hover:border-[#005C53] transition-colors">
            <div className="h-10 w-10 rounded-xl bg-[#8DE4B1]/20 text-[#005C53] flex items-center justify-center font-bold mb-6">1</div>
            <h3 className="text-lg font-bold text-slate-900 font-outfit mb-3">Book and Lock</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Taker places a rental request. The server locks the listing using PostgreSQL and Redis distributed locks to prevent duplicate bookings instantly.
            </p>
          </div>

          <div className="glass-panel p-8 rounded-3xl text-left border border-[#EAE6DF] relative overflow-hidden group hover:border-[#005C53] transition-colors">
            <div className="h-10 w-10 rounded-xl bg-[#8DE4B1]/20 text-[#005C53] flex items-center justify-center font-bold mb-6">2</div>
            <h3 className="text-lg font-bold text-slate-900 font-outfit mb-3">Instant Scan Handoff</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Meet on campus and scan the taker's handoff QR code. The ledger holding escrow deposit and upfront rent is completed instantly in real-time.
            </p>
          </div>

          <div className="glass-panel p-8 rounded-3xl text-left border border-[#EAE6DF] relative overflow-hidden group hover:border-[#005C53] transition-colors">
            <div className="h-10 w-10 rounded-xl bg-[#8DE4B1]/20 text-[#005C53] flex items-center justify-center font-bold mb-6">3</div>
            <h3 className="text-lg font-bold text-slate-900 font-outfit mb-3">Return & Auto-Close</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Lender scans the return QR. Our persistent background BullMQ worker runs a 2-hour dispute auto-release timer, wrapping up details amicably.
            </p>
          </div>
        </div>
      </section>

      {/* Campus Trust Stats Section */}
      <section className="bg-white border-t border-[#EAE6DF] py-20 px-4">
        <div className="mx-auto max-w-7xl sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
          <div className="glass-panel p-6 rounded-3xl border border-[#EAE6DF] bg-[#FDFBF7]">
            <h4 className="text-3xl font-extrabold text-[#005C53] font-outfit">100%</h4>
            <p className="text-xs text-slate-500 font-semibold uppercase mt-2">Verified Students</p>
          </div>
          <div className="glass-panel p-6 rounded-3xl border border-[#EAE6DF] bg-[#FDFBF7]">
            <h4 className="text-3xl font-extrabold text-[#005C53] font-outfit">5.0 ★</h4>
            <p className="text-xs text-slate-500 font-semibold uppercase mt-2">Average Peer Score</p>
          </div>
          <div className="glass-panel p-6 rounded-3xl border border-[#EAE6DF] bg-[#FDFBF7]">
            <h4 className="text-3xl font-extrabold text-[#005C53] font-outfit">Zero</h4>
            <p className="text-xs text-slate-500 font-semibold uppercase mt-2">Double Bookings</p>
          </div>
          <div className="glass-panel p-6 rounded-3xl border border-[#EAE6DF] bg-[#FDFBF7]">
            <h4 className="text-3xl font-extrabold text-[#005C53] font-outfit">&lt; 5s</h4>
            <p className="text-xs text-slate-500 font-semibold uppercase mt-2">Handoff Scan Sync</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#EAE6DF] py-8 text-center text-xs text-slate-400">
        <p>&copy; {new Date().getFullYear()} CampusRental. Built for trust and peer economy.</p>
      </footer>
    </div>
  );
}
