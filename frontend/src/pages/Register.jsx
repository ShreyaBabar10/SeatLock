import { useState } from 'react';

import {
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';

import { motion } from 'framer-motion';

import {
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  Ticket,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function updateField(e) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;

    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter a valid name.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    if (new TextEncoder().encode(form.password).length > 72) {
      setError('Password is too long.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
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

  const fields = [
    {
      name: 'name',
      label: 'Full name',
      icon: User,
      type: 'text',
      placeholder: 'Your full name',
      autoComplete: 'name',
    },
    {
      name: 'email',
      label: 'Email address',
      icon: Mail,
      type: 'email',
      placeholder: 'you@example.com',
      autoComplete: 'email',
    },
    {
      name: 'password',
      label: 'Password',
      icon: LockKeyhole,
      type: showPassword ? 'text' : 'password',
      placeholder: 'Minimum 8 characters',
      autoComplete: 'new-password',
    },
    {
      name: 'confirmPassword',
      label: 'Confirm password',
      icon: LockKeyhole,
      type: showPassword ? 'text' : 'password',
      placeholder: 'Re-enter password',
      autoComplete: 'new-password',
    },
  ];

  return (
    <div className="page-container py-12">

      <div className="grid lg:grid-cols-2 max-w-6xl mx-auto
        rounded-3xl overflow-hidden border border-white/10
        bg-surface"
      >
        <div className="hidden lg:flex relative isolate
          flex-col justify-end p-12 overflow-hidden"
        >
          <img
            src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=85"
            alt="Festival experience"
            className="absolute inset-0 w-full h-full
              object-cover -z-20"
          />

          <div className="absolute inset-0 -z-10
            bg-gradient-to-t from-background
            via-background/65 to-primary/20"
          />

          <Ticket size={44} className="text-primary-light mb-6" />

          <h2 className="text-5xl font-extrabold leading-tight">
            Be part of something extraordinary.
          </h2>

          <p className="text-gray-300 mt-5 leading-7">
            One account. Endless live experiences.
          </p>

          <div className="flex items-center gap-3
            text-sm text-success mt-8"
          >
            <ShieldCheck size={21} />
            Secure account and protected bookings
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="p-7 md:p-12"
        >
          <p className="text-xs tracking-[0.2em]
            text-primary-light font-bold mb-4"
          >
            JOIN SEATLOCK
          </p>

          <h1 className="text-4xl font-extrabold">
            Create account.
          </h1>

          <p className="text-muted mt-3 mb-7">
            Your next experience starts here.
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

          <form onSubmit={handleSubmit} className="space-y-4">

            {fields.map((field) => {
              const Icon = field.icon;

              return (
                <div key={field.name}>

                  <label
                    htmlFor={field.name}
                    className="text-sm font-semibold"
                  >
                    {field.label}
                  </label>

                  <div className="relative mt-2">

                    <Icon size={18} className="absolute left-4
                      top-1/2 -translate-y-1/2 text-muted"
                    />

                    <input
                      id={field.name}
                      name={field.name}
                      type={field.type}
                      autoComplete={field.autoComplete}
                      required
                      value={form[field.name]}
                      onChange={updateField}
                      placeholder={field.placeholder}
                      className="input-field w-full pl-12 pr-12"
                    />

                    {field.name === 'password' && (
                      <button
                        type="button"
                        aria-label={showPassword
                          ? 'Hide password'
                          : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2
                          -translate-y-1/2 text-muted"
                      >
                        {showPassword
                          ? <EyeOff size={19} />
                          : <Eye size={19} />}
                      </button>
                    )}

                  </div>
                </div>
              );
            })}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center
                disabled:opacity-50"
            >
              {loading ? (
                <>
                  <LoaderCircle size={20} className="animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account
                  <ArrowRight size={19} />
                </>
              )}
            </button>

          </form>

          <p className="text-sm text-muted text-center mt-7">
            Already have an account?{' '}
            <Link
              to="/login"
              state={location.state}
              className="text-primary-light font-bold"
            >
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}