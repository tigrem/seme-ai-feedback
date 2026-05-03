import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import { LayoutDashboard, LogIn, UserPlus, MessageSquare, Menu, X, LogOut, ShieldCheck, UserCircle } from 'lucide-react';
import AdminLogin from './components/auth/AdminLogin';
import MerchantRegister from './components/auth/MerchantRegister';
import MerchantLogin from './components/auth/MerchantLogin';
import AdminDashboard from './components/dashboard/AdminDashboard';
import MerchantDashboard from './components/dashboard/MerchantDashboard';
import PublicFeedback from './components/public/PublicFeedback';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const authUser = localStorage.getItem('seme_user');
    if (authUser) setUser(JSON.parse(authUser));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('seme_user');
    setUser(null);
    navigate('/');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-purple-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-purple-200 group-hover:scale-105 transition-transform">
              <ShieldCheck size={24} />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-purple-600 to-cyan-600 bg-clip-text text-transparent">
              Seme Insight
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link to="/feedback" className="text-sm font-medium text-slate-600 hover:text-purple-600 transition-colors">
              Public Feedback
            </Link>
            {user ? (
              <>
                {user.role === 'ADMIN' ? (
                  <Link to="/admin/dashboard" className="text-sm font-medium text-slate-600 hover:text-purple-600 transition-colors">
                    Admin Dashboard
                  </Link>
                ) : (
                  <Link to="/merchant/dashboard" className="text-sm font-medium text-slate-600 hover:text-purple-600 transition-colors">
                    Merchant Dashboard
                  </Link>
                )}
                <div className="flex items-center gap-3 pl-6 border-l border-slate-200">
                  <span className="text-xs font-semibold px-2 py-1 bg-purple-50 text-purple-600 rounded-full">
                    {user.role}
                  </span>
                  <Button variant="ghost" size="sm" onClick={handleLogout} className="text-slate-600 hover:text-red-600">
                    <LogOut size={18} className="mr-2" /> Logout
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-4">
                <Link to="/merchant/login">
                  <Button variant="ghost" size="sm">Merchant Login</Button>
                </Link>
                <Link to="/merchant/register">
                  <Button size="sm" className="bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-100">
                    Merchant Registration
                  </Button>
                </Link>
                <Link to="/admin/login">
                  <Button variant="ghost" size="sm" className="text-slate-400 hover:text-slate-600">Admin</Button>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 rounded-md text-slate-600 hover:text-purple-600 hover:bg-purple-50 transition-colors"
            >
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden bg-white border-b border-purple-50 shadow-xl"
          >
            <div className="px-4 pt-2 pb-6 space-y-2">
              <Link
                to="/feedback"
                className="block px-3 py-2 rounded-md text-base font-medium text-slate-600 hover:text-purple-600 hover:bg-purple-50"
                onClick={() => setIsOpen(false)}
              >
                Public Feedback
              </Link>
              {user ? (
                <>
                  {user.role === 'ADMIN' ? (
                    <Link
                      to="/admin/dashboard"
                      className="block px-3 py-2 rounded-md text-base font-medium text-slate-600 hover:text-purple-600 hover:bg-purple-50"
                      onClick={() => setIsOpen(false)}
                    >
                      Admin Dashboard
                    </Link>
                  ) : (
                    <Link
                      to="/merchant/dashboard"
                      className="block px-3 py-2 rounded-md text-base font-medium text-slate-600 hover:text-purple-600 hover:bg-purple-50"
                      onClick={() => setIsOpen(false)}
                    >
                      Merchant Dashboard
                    </Link>
                  )}
                  <button
                    onClick={() => { handleLogout(); setIsOpen(false); }}
                    className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-1 gap-2 pt-4 border-t border-slate-100">
                  <Link to="/merchant/login" onClick={() => setIsOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start text-slate-600">
                      <LogIn size={18} className="mr-2" /> Merchant Login
                    </Button>
                  </Link>
                  <Link to="/merchant/register" onClick={() => setIsOpen(false)}>
                    <Button className="w-full justify-start bg-purple-600">
                      <UserPlus size={18} className="mr-2" /> Merchant Registration
                    </Button>
                  </Link>
                  <Link to="/admin/login" onClick={() => setIsOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start text-slate-400">
                      <ShieldCheck size={18} className="mr-2" /> Admin Portal
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const Hero = () => (
  <div className="relative pt-32 pb-20 overflow-hidden">
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10 overflow-hidden pointer-events-none">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-100/50 rounded-full blur-3xl opacity-60 animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-cyan-100/50 rounded-full blur-3xl opacity-60 animate-pulse delay-700" />
    </div>

    <div className="max-w-7xl mx-auto px-4 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight mb-6">
          Intelligence for <br />
          <span className="bg-gradient-to-r from-purple-600 to-cyan-500 bg-clip-text text-transparent">
            Ethiopian Businesses
          </span>
        </h1>
        <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto mb-10 leading-relaxed">
          Seme Insight uses advanced AI to translate, analyze, and score customer feedback in real-time. Empower your business with data-driven decisions.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/merchant/register">
            <Button size="lg" className="bg-purple-600 hover:bg-purple-700 px-8 py-6 text-lg rounded-xl shadow-xl shadow-purple-200">
              Merchant Registration
            </Button>
          </Link>
          <Link to="/feedback">
            <Button size="lg" variant="outline" className="px-8 py-6 text-lg rounded-xl border-slate-200">
              Submit Feedback
            </Button>
          </Link>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3, duration: 0.8 }}
        className="mt-20 relative max-w-5xl mx-auto"
      >
        <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-white">
          <img
            src="https://storage.googleapis.com/dala-prod-public-storage/generated-images/e25ade91-093d-44f4-a7b8-856fe5b0f5e6/dashboard-analytics-preview-0751d9bb-1777641231707.webp"
            alt="Seme Insight Dashboard Preview"
            className="w-full h-auto"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-purple-900/20 to-transparent pointer-events-none" />
        </div>
        <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-cyan-400 rounded-full blur-2xl opacity-40 animate-pulse" />
        <div className="absolute -top-6 -left-6 w-24 h-24 bg-purple-400 rounded-full blur-2xl opacity-40 animate-pulse" />
      </motion.div>
    </div>
  </div>
);

const AppContent = () => {
  return (
    <div className="min-h-screen bg-[#FAF5FF]">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Hero />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/merchant/login" element={<MerchantLogin />} />
          <Route path="/merchant/register" element={<MerchantRegister />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/merchant/dashboard" element={<MerchantDashboard />} />
          <Route path="/feedback" element={<PublicFeedback />} />
        </Routes>
      </main>
      <Toaster position="top-center" />
    </div>
  );
};

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}