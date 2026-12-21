import { Link } from 'react-router-dom';

import {
  Ticket,
  ShieldCheck,
  Zap,
  ArrowUpRight,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

export default function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <footer className="relative overflow-hidden
      border-t border-white/10 bg-[#0c0d12]"
    >
      <div className="absolute -bottom-40 left-1/3
        w-96 h-96 bg-primary/10 blur-[120px]
        rounded-full pointer-events-none"
      />

      <div className="page-container relative py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2
          lg:grid-cols-4 gap-12"
        >
          {/* Brand */}
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl
                bg-primary flex items-center justify-center"
              >
                <Ticket size={22} />
              </div>

              <span className="font-display text-2xl font-extrabold">
                Seat<span className="text-primary-light">Lock</span>
              </span>
            </Link>

            <p className="text-muted text-sm leading-7 mt-5">
              Your next unforgettable experience starts here.
              Discover events, secure your seats and be part
              of the moment.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-bold mb-5">Explore</h3>

            <div className="flex flex-col gap-4 text-sm text-muted">
              <Link to="/events" className="hover:text-white">
                All Events
              </Link>

              <Link
                to="/events?category=Music"
                className="hover:text-white"
              >
                Music & Concerts
              </Link>

              <Link
                to="/events?category=Sports"
                className="hover:text-white"
              >
                Sports
              </Link>

              <Link
                to="/events?category=Comedy"
                className="hover:text-white"
              >
                Comedy Shows
              </Link>

              <Link
                to="/events?category=Theatre"
                className="hover:text-white"
              >
                Theatre
              </Link>

              <Link
                to="/events?category=Festivals"
                className="hover:text-white"
              >
                Festivals
              </Link>
            </div>
          </div>

          {/* Role-Based Account Navigation */}
          <div>
            <h3 className="font-bold mb-5">
              {isAuthenticated && isAdmin
                ? 'Administration'
                : 'Your Account'}
            </h3>

            <div className="flex flex-col gap-4 text-sm text-muted">

              {isAuthenticated ? (
                isAdmin ? (
                  <>
                    <Link
                      to="/admin"
                      className="hover:text-white"
                    >
                      Admin Dashboard
                    </Link>

                    <Link
                      to="/events"
                      className="hover:text-white"
                    >
                      View Events
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/my-bookings"
                      className="hover:text-white"
                    >
                      My Bookings
                    </Link>

                    <Link
                      to="/events"
                      className="hover:text-white"
                    >
                      Explore Events
                    </Link>
                  </>
                )
              ) : (
                <>
                  <Link
                    to="/login"
                    className="hover:text-white"
                  >
                    Sign In
                  </Link>

                  <Link
                    to="/register"
                    className="hover:text-white"
                  >
                    Create Account
                  </Link>
                </>
              )}

            </div>
          </div>

          {/* Platform */}
          <div>
            <h3 className="font-bold mb-5">
              Built for the Moment
            </h3>

            <div className="space-y-4">
              <div className="flex items-center gap-3 text-sm text-muted">
                <ShieldCheck
                  size={20}
                  className="text-success"
                />
                Protected Seat Reservations
              </div>

              <div className="flex items-center gap-3 text-sm text-muted">
                <Zap
                  size={20}
                  className="text-primary-light"
                />
                Real-Time Seat Availability
              </div>

              <Link
                to={isAuthenticated && isAdmin
                  ? '/admin'
                  : '/events'}
                className="inline-flex items-center gap-2
                  text-sm text-primary-light font-semibold"
              >
                {isAuthenticated && isAdmin
                  ? 'Manage Your Events'
                  : 'Find Your Next Event'}

                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-12 pt-6
          flex flex-col sm:flex-row gap-4
          justify-between text-xs text-muted"
        >
          <p>
            © {new Date().getFullYear()} SeatLock.
            All rights reserved.
          </p>

          <p>
            Designed for experiences. Engineered for scale.
          </p>
        </div>
      </div>
    </footer>
  );
}