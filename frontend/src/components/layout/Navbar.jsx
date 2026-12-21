import { useEffect, useState } from 'react';

import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from 'react-router-dom';

import {
  Ticket,
  Menu,
  X,
  UserRound,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  ArrowUpRight,
} from 'lucide-react';

import {
  motion,
  AnimatePresence,
} from 'framer-motion';

import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const {
    user,
    isAuthenticated,
    isAdmin,
    logout,
  } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  // Role-based navigation
  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Explore Events', path: '/events' },

    ...(isAuthenticated && !isAdmin
      ? [{ name: 'My Bookings', path: '/my-bookings' }]
      : []),

    ...(isAuthenticated && isAdmin
      ? [{ name: 'Admin Dashboard', path: '/admin' }]
      : []),
  ];

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 30);
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll);

    return () =>
      window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={`fixed top-0 left-0 right-0 z-50
        transition-all duration-300 ${
          scrolled
            ? 'bg-[#101116]/90 backdrop-blur-xl border-b border-white/10'
            : 'bg-[#101116]/40 backdrop-blur-md'
        }`}
    >
      <div className="page-container h-[76px] flex items-center justify-between">

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-3 group"
        >
          <motion.div
            whileHover={{ rotate: -12, scale: 1.08 }}
            className="w-11 h-11 rounded-xl
              bg-gradient-to-br from-[#a68bff] to-[#6341dc]
              flex items-center justify-center
              shadow-[0_0_24px_rgba(121,88,237,0.4)]"
          >
            <Ticket size={24} strokeWidth={2.2} />
          </motion.div>

          <span className="font-display text-[24px] font-extrabold tracking-tight">
            Seat<span className="text-primary-light">Lock</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-9">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === '/'}
              className={({ isActive }) =>
                `relative py-3 text-sm font-semibold
                transition-colors ${
                  isActive
                    ? 'text-white'
                    : 'text-[#a4a5b5] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {link.name}

                  {isActive && (
                    <motion.span
                      layoutId="active-nav"
                      className="absolute bottom-0 left-0 right-0
                        h-[2px] rounded-full bg-primary-light
                        shadow-[0_0_12px_#7958ed]"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Authentication */}
        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated ? (
            <div className="relative">
              <button
                onClick={() =>
                  setProfileOpen(!profileOpen)
                }
                aria-expanded={profileOpen}
                className="flex items-center gap-3
                  rounded-xl border border-white/10
                  bg-white/5 px-3 py-2 hover:bg-white/10
                  transition-colors"
              >
                <div className="w-9 h-9 rounded-full
                  bg-primary/20 text-primary-light
                  flex items-center justify-center
                  font-bold"
                >
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>

                <div className="text-left">
                  <span className="block text-sm font-semibold max-w-28 truncate">
                    {user?.name?.split(' ')[0]}
                  </span>

                  {isAdmin && (
                    <span className="block text-[10px] font-semibold text-primary-light">
                      Administrator
                    </span>
                  )}
                </div>

                <ChevronDown size={15} />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="absolute right-0 top-[60px]
                      w-64 glass-panel p-3 shadow-2xl"
                  >
                    <div className="px-3 py-3 border-b border-white/10">
                      <p className="font-bold truncate">
                        {user?.name}
                      </p>

                      <p className="text-xs text-muted mt-1 truncate">
                        {user?.email}
                      </p>

                      <span className="inline-flex mt-2 px-2 py-1
                        rounded-md bg-primary/15 text-primary-light
                        text-[10px] font-semibold uppercase tracking-wider"
                      >
                        {isAdmin ? 'Administrator' : 'Customer'}
                      </span>
                    </div>

                    {/* Customer-only bookings */}
                    {!isAdmin && (
                      <Link
                        to="/my-bookings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 p-3
                          rounded-lg hover:bg-white/5 text-sm"
                      >
                        <Ticket size={17} />
                        My Bookings
                      </Link>
                    )}

                    {/* Admin-only dashboard */}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 p-3
                          rounded-lg hover:bg-white/5 text-sm"
                      >
                        <LayoutDashboard size={17} />
                        Admin Dashboard
                      </Link>
                    )}

                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-3 p-3
                        w-full rounded-lg text-red-400
                        hover:bg-red-500/10 text-sm"
                    >
                      <LogOut size={17} />
                      Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-semibold
                  text-muted hover:text-white transition-colors"
              >
                Sign In
              </Link>

              <Link
                to="/register"
                className="btn-primary !px-5 !py-3 text-sm"
              >
                Get Started
                <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="md:hidden p-2 rounded-lg
            bg-white/5 border border-white/10"
        >
          {mobileOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* Mobile Navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden overflow-hidden
              bg-[#101116] border-t border-white/10"
          >
            <div className="page-container py-5 space-y-2">
              {navLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end={link.path === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block p-3 rounded-xl font-semibold ${
                      isActive
                        ? 'bg-primary/15 text-primary-light'
                        : 'text-muted hover:bg-white/5'
                    }`
                  }
                >
                  {link.name}
                </NavLink>
              ))}

              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-3 p-3
                    border-t border-white/10 mt-3"
                  >
                    <UserRound size={18} />

                    <div>
                      <p className="font-semibold">
                        {user?.name}
                      </p>

                      <p className="text-xs text-primary-light mt-1">
                        {isAdmin ? 'Administrator' : 'Customer'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3
                      w-full text-left p-3 text-red-400
                      rounded-xl hover:bg-red-500/10"
                  >
                    <LogOut size={17} />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-3">
                  <Link
                    to="/login"
                    className="btn-secondary"
                  >
                    Sign In
                  </Link>

                  <Link
                    to="/register"
                    className="btn-primary"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}