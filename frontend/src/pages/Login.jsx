import { useState } from 'react';
import {
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import { motion } from 'framer-motion';

import {
  Ticket,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;

    setError('');
    setLoading(true);

    try {
      await login({
        email: email.trim(),
        password,
      });

      const from = location.state?.from;

      const destination =
        typeof from === 'string'
          ? from
          : from?.pathname
            ? from.pathname + (from.search || '')
            : '/events';

      navigate(destination, { replace: true });

    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-container py-12">

      <div className="grid lg:grid-cols-2 max-w-6xl mx-auto
        rounded-3xl overflow-hidden border border-white/10
        bg-surface min-h-[620px]"
      >
        <div className="hidden lg:flex relative isolate
          flex-col justify-end p-12 overflow-hidden"
        >
          <img
            src="https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1200&q=85"
            alt="Live music experience"
            className="absolute inset-0 w-full h-full
              object-cover -z-20"
          />

          <div className="absolute inset-0 -z-10
            bg-gradient-to-t from-background
            via-background/60 to-primary/20"
          />

          <Ticket size={42} className="text-primary-light mb-6" />

          <h2 className="text-5xl font-extrabold leading-tight">
            Your next unforgettable moment awaits.
          </h2>

          <p className="text-gray-300 mt-5 leading-7">
            Discover live experiences and secure your
            seats with SeatLock.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="p-7 md:p-12 flex flex-col justify-center"
        >
          <p className="text-xs tracking-[0.2em]
            text-primary-light font-bold mb-4"
          >
            WELCOME BACK
          </p>

          <h1 className="text-4xl font-extrabold">
            Sign in.
          </h1>

          <p className="text-muted mt-3 mb-8">
            Continue your SeatLock experience.
          </p>

          {error && (
            <div role="alert" className="flex gap-3 p-4 mb-5
              rounded-xl bg-red-500/10 border border-red-500/30
              text-red-400 text-sm"
            >
              <AlertCircle size={19} className="shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label htmlFor="email" className="text-sm font-semibold">
                Email address
              </label>

              <div className="relative mt-2">
                <Mail size={18} className="absolute left-4 top-1/2
                  -translate-y-1/2 text-muted"
                />

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field w-full pl-12"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-semibold">
                Password
              </label>

              <div className="relative mt-2">
                <LockKeyhole size={18} className="absolute left-4
                  top-1/2 -translate-y-1/2 text-muted"
                />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field w-full pl-12 pr-12"
                />

                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2
                    -translate-y-1/2 text-muted"
                >
                  {showPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center
                disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle size={20} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>

          <p className="text-sm text-muted text-center mt-8">
            New to SeatLock?{' '}
            <Link
              to="/register"
              state={location.state}
              className="text-primary-light font-bold"
            >
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
    );}