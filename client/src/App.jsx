import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Bell, LogOut, User as UserIcon, HelpCircle, ArrowRight, ShieldCheck, Tag } from 'lucide-react';
import api from './api.js';

// Pages
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ListingDetail from './pages/ListingDetail.jsx';
import CreateListing from './pages/CreateListing.jsx';
import MyRentals from './pages/MyRentals.jsx';
import RentalDetail from './pages/RentalDetail.jsx';
import Profile from './pages/Profile.jsx';

const queryClient = new QueryClient();

// Auth & Mode Context
const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [sseConnected, setSseConnected] = useState(false);
  const [mode, setMode] = useState('rent'); // 'rent' or 'lend'

  // Fetch current user session
  const fetchUser = async () => {
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
    } catch (err) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  // Set up SSE notifications
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setSseConnected(false);
      return;
    }

    console.log('Connecting to Server-Sent Events notifications...');
    const eventSource = new EventSource('/api/events/notifications');

    eventSource.onopen = () => {
      console.log('SSE connection successfully opened.');
      setSseConnected(true);
    };

    eventSource.addEventListener('notification', (e) => {
      const notif = JSON.parse(e.data);
      console.log('New real-time notification received:', notif);
      setNotifications((prev) => [notif, ...prev]);
    });

    eventSource.onerror = (err) => {
      console.error('SSE connection error:', err);
      setSseConnected(false);
    };

    const loadUnread = async () => {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data.notifications);
      } catch (err) {
        console.error('Error fetching unread notifications:', err);
      }
    };
    loadUnread();

    return () => {
      eventSource.close();
      console.log('SSE connection closed.');
    };
  }, [user]);

  const login = (userData) => {
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null);
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const clearNotifications = async () => {
    try {
      await api.patch('/notifications/read');
      setNotifications([]);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, sseConnected, notifications, mode, setMode, fetchUser, login, logout, clearNotifications }}>
      {children}
    </AuthContext.Provider>
  );
};

// Route Guard
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#FDFBF7]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-t-[#005C53] border-gray-200"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
};

// Main Layout Wrapper
const MainLayout = () => {
  const { user, logout, notifications, clearNotifications, sseConnected, mode, setMode } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  // Pick dynamic mode details
  const isRentMode = mode === 'rent';
  const modeColorClass = isRentMode ? 'text-[#005C53] bg-[#8DE4B1]/20' : 'text-[#1E5631] bg-[#1E5631]/10';
  const modeBorderClass = isRentMode ? 'border-[#005C53]' : 'border-[#1E5631]';

  return (
    <div className="flex min-h-screen flex-col bg-[#FDFBF7] text-slate-800 reveal-in">
      {/* Editorial Sticky Header */}
      <header className="sticky top-0 z-50 border-b border-[#EAE6DF] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <span className="text-2xl font-black tracking-tight text-slate-900 font-outfit">
                Campus<span className="serif-title italic font-normal text-[#005C53]">Rental</span>
              </span>
            </Link>

            {/* Platform Nav */}
            <nav className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className="text-sm font-semibold text-slate-600 hover:text-[#005C53] transition-colors">Marketplace</Link>
              <Link to="/my-rentals" className="text-sm font-semibold text-slate-600 hover:text-[#005C53] transition-colors">My Rentals</Link>
              <Link to="/create-listing" className="text-sm font-semibold text-slate-600 hover:text-[#005C53] transition-colors">List Item</Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* Dynamic Mode Switcher (Tactile Toggle Button) */}
            <div className="flex items-center rounded-full bg-[#F6F3EC] p-0.5 border border-[#EAE6DF]">
              <button
                onClick={() => setMode('rent')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                  isRentMode ? 'bg-[#005C53] text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Rent Mode
              </button>
              <button
                onClick={() => setMode('lend')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
                  !isRentMode ? 'bg-[#1E5631] text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Lend Mode
              </button>
            </div>

            {/* SSE Live Status Indicator */}
            {sseConnected ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                Live Connection
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-600 uppercase tracking-wider">
                Connecting
              </span>
            )}

            {/* Notification Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative rounded-full p-2 text-slate-500 hover:bg-[#F6F3EC] hover:text-slate-950 transition-colors focus:outline-none border border-[#EAE6DF]"
              >
                <Bell size={18} />
                {notifications.length > 0 && (
                  <span className="absolute top-0 right-0 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white ring-2 ring-white">
                    {notifications.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-3 w-80 rounded-2xl border border-[#EAE6DF] bg-white p-4 shadow-xl focus:outline-none z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-[#EAE6DF]">
                    <span className="font-bold text-slate-800 text-sm">Real-time alerts</span>
                    {notifications.length > 0 && (
                      <button 
                        onClick={clearNotifications}
                        className="text-xs text-[#005C53] hover:underline font-bold"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                  <div className="mt-2 max-h-60 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">No new alerts</p>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            setShowNotifications(false);
                            if (n.payload?.rentalId) {
                              navigate(`/rental/${n.payload.rentalId}`);
                            }
                          }}
                          className="rounded-xl p-2.5 hover:bg-[#FDFBF7] cursor-pointer transition-colors border border-[#EAE6DF]"
                        >
                          <div className="flex justify-between items-start">
                            <span className="text-[10px] font-bold text-[#005C53] uppercase">{n.type.replace('_', ' ')}</span>
                            <span className="text-[9px] text-slate-400">{new Date(n.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{n.payload?.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile trigger */}
            <Link to="/profile" className="flex items-center gap-2 hover:opacity-85 transition-opacity">
              <div className="h-8.5 w-8.5 rounded-full bg-[#F6F3EC] border border-[#EAE6DF] flex items-center justify-center font-bold text-slate-700 overflow-hidden shadow-sm">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  <UserIcon size={16} />
                )}
              </div>
            </Link>

            {/* Log Out */}
            <button 
              onClick={logout}
              className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors border border-[#EAE6DF]"
              title="Logout"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8 mx-auto w-full max-w-7xl">
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/listing/:id" element={<ListingDetail />} />
          <Route path="/create-listing" element={<CreateListing />} />
          <Route path="/my-rentals" element={<MyRentals />} />
          <Route path="/rental/:id" element={<RentalDetail />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            } />
          </Routes>
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  );
}
