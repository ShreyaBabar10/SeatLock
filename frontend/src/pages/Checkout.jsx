import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import {
  Clock3,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  LockKeyhole,
  LoaderCircle,
  Ticket,
  MapPin,
  CalendarDays,
  CreditCard,
} from 'lucide-react';

import PaymentMethods, {
  initialPaymentDetails,
  validatePaymentDetails,
  getPaymentMethodLabel,
} from '../components/payment/PaymentMethods';

import {
  reservationAPI,
  paymentAPI,
  getErrorMessage,
} from '../services/api';

import {
  formatCurrency,
  formatDate,
  formatCountdown,
  createIdempotencyKey,
} from '../utils/formatters';

export default function Checkout() {
  const { reservationId } = useParams();
  const navigate = useNavigate();

  const [reservation, setReservation] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const [simulateFailure, setSimulateFailure] = useState(false);

  const [paymentDetails, setPaymentDetails] = useState({
    ...initialPaymentDetails,
  });

  const [paymentError, setPaymentError] = useState('');

  const deadlineRef = useRef(0);
  const requestRef = useRef(null);
  const busyRef = useRef(false);

  const loadReservation = useCallback(async () => {
    try {
      const response =
        await reservationAPI.getById(reservationId);

      const data = response.data.data;
      const result = data.reservation || data;

      const serverTime = new Date(
        data.serverTime ||
        response.data.serverTime ||
        Date.now()
      ).getTime();

      const expiresAt = new Date(
        result.expiresAt
      ).getTime();

      const seconds =
        data.remainingSeconds ??
        result.remainingSeconds ??
        Math.max(0, (expiresAt - serverTime) / 1000);

      deadlineRef.current =
        Date.now() + seconds * 1000;

      setReservation(result);
      setRemaining(Math.max(0, Math.ceil(seconds)));

    } catch (err) {
      setError(getErrorMessage(err));

    } finally {
      setLoading(false);
    }
  }, [reservationId]);

  useEffect(() => {
    requestRef.current = null;

    setPaymentDetails({
      ...initialPaymentDetails,
    });

    setPaymentError('');
    setSimulateFailure(false);
    setError('');
    setLoading(true);

    loadReservation();
  }, [loadReservation]);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining(
        Math.max(
          0,
          Math.ceil(
            (deadlineRef.current - Date.now()) / 1000
          )
        )
      );
    }, 250);

    return () => clearInterval(interval);
  }, []);

  function handlePaymentDetailsChange(details) {
    setPaymentDetails(details);
    setPaymentError('');
  }

  function validatePayment() {
    const validationError =
      validatePaymentDetails(paymentDetails);

    setPaymentError(validationError);

    return !validationError;
  }

  async function handlePayment() {
    if (
      busyRef.current ||
      deadlineRef.current <= Date.now() ||
      reservation?.status !== 'PENDING'
    ) return;

    if (!validatePayment()) {
      document.getElementById('payment-methods')
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });

      return;
    }

    busyRef.current = true;

    setBusy(true);
    setProcessing(true);
    setError('');

    if (
      !requestRef.current ||
      requestRef.current.simulateFailure !== simulateFailure
    ) {
      requestRef.current = {
        key: createIdempotencyKey(),
        simulateFailure,
      };
    }

    try {
      const response = await paymentAPI.process({
        reservationId,
        idempotencyKey: requestRef.current.key,
        simulateFailure,
      });

      const data = response.data.data;
      const booking = data.booking;

      if (
        booking &&
        data.payment?.status === 'SUCCESS'
      ) {
        navigate(
          `/confirmation/${booking._id || booking.id}`,
          { replace: true }
        );

        return;
      }

      setError(
        'Payment failed. Your reserved seats have been released.'
      );

      await loadReservation();

    } catch (err) {
      setError(getErrorMessage(err));

      if (err.response?.status === 409) {
        await loadReservation();
      }

    } finally {
      busyRef.current = false;

      setBusy(false);
      setProcessing(false);
    }
  }

  async function handleCancel() {
    if (busyRef.current) return;

    if (!window.confirm(
      'Cancel this reservation and release your seats?'
    )) return;

    busyRef.current = true;
    setBusy(true);

    try {
      await reservationAPI.cancel(reservationId);

      const eventId =
        reservation.event?._id ||
        reservation.event?.id ||
        reservation.event;

      navigate(`/events/${eventId}/seats`, {
        replace: true,
      });

    } catch (err) {
      setError(getErrorMessage(err));
      await loadReservation();

    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container py-16 space-y-6">
        <div className="skeleton h-20" />
        <div className="skeleton h-96" />
      </div>
    );
  }

  if (!reservation) {
    return (
      <div className="page-container py-20 text-center">

        <AlertCircle
          size={45}
          className="mx-auto text-red-400 mb-5"
        />

        <h1 className="text-3xl font-bold">
          Reservation unavailable
        </h1>

        <p className="text-muted mt-4">
          {error}
        </p>

        <Link to="/events" className="btn-primary mt-7">
          Explore Events
        </Link>

      </div>
    );
  }

  const event = reservation.event;
  const seats = reservation.seats || [];

  const eventId =
    event?._id || event?.id || event;

  const expired =
    remaining <= 0 ||
    reservation.status === 'EXPIRED';

  const active =
    reservation.status === 'PENDING' && !expired;

  const critical = remaining <= 60;

  const selectedMethod =
    getPaymentMethodLabel(paymentDetails);

  return (
    <div className="page-container py-8">

      {/* BACK TO SEATS */}

      <Link
        to={`/events/${eventId}/seats`}
        className="inline-flex items-center gap-2
          text-muted hover:text-white mb-5"
      >
        <ArrowLeft size={17} />
        Back to Seats
      </Link>

      <p className="text-[10px] tracking-[0.2em]
        text-primary-light font-bold mb-3"
      >
        STEP 02 / SECURE CHECKOUT
      </p>

      <h1 className="text-3xl md:text-4xl font-extrabold">
        Complete your booking.
      </h1>

      {/* RESERVATION COUNTDOWN */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-2xl border p-4 md:p-5 my-6
          flex flex-wrap items-center
          justify-between gap-4 ${
            critical
              ? 'bg-red-500/10 border-red-500/40'
              : 'bg-warning/10 border-warning/30'
          }`}
      >
        <div className="flex items-center gap-4">

          <div className="p-3 rounded-xl bg-warning/15">
            <Clock3
              size={24}
              className="text-warning"
            />
          </div>

          <div>
            <h2 className="font-extrabold text-base">
              {active
                ? 'Your seats are temporarily locked'
                : `Reservation ${
                    reservation.status === 'PENDING'
                      ? 'expired'
                      : reservation.status.toLowerCase()
                  }`}
            </h2>

            <p className="text-xs text-muted mt-2">
              {active
                ? 'Complete payment before the timer expires.'
                : 'This reservation is no longer available for payment.'}
            </p>
          </div>

        </div>

        <div className={`text-3xl font-extrabold
          tabular-nums ${
            critical
              ? 'text-red-400'
              : 'text-warning'
          }`}
        >
          {formatCountdown(active ? remaining : 0)}
        </div>

      </motion.div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          className="flex gap-3 p-4 mb-5
            rounded-xl border border-red-500/30
            bg-red-500/10 text-red-400"
        >
          <AlertCircle
            size={20}
            className="shrink-0"
          />

          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_350px]
        gap-6 items-start"
      >

        <div className="space-y-5">

          {/* EVENT SUMMARY */}

          <section className="glass-panel p-5">

            <h2 className="text-lg font-extrabold mb-4">
              Your event
            </h2>

            <div className="flex flex-col sm:flex-row gap-4">

              {event?.imageUrl && (
                <img
                  src={event.imageUrl}
                  alt={event.title}
                  className="w-full sm:w-36 h-28
                    object-cover rounded-xl"
                />
              )}

              <div>

                <h3 className="text-xl font-bold">
                  {event?.title || 'Event booking'}
                </h3>

                <p className="flex items-center gap-2
                  text-sm text-muted mt-3"
                >
                  <MapPin size={15} />
                  {event?.venue}, {event?.city}
                </p>

                {event?.eventDate && (
                  <p className="flex items-center gap-2
                    text-sm text-muted mt-2"
                  >
                    <CalendarDays size={15} />
                    {formatDate(event.eventDate)}
                  </p>
                )}

              </div>

            </div>

          </section>

          {/* RESERVED SEATS */}

          <section className="glass-panel p-5">

            <div className="flex items-center
              justify-between gap-3 mb-4"
            >
              <h2 className="text-lg font-extrabold">
                Reserved seats
              </h2>

              <span className="rounded-full
                bg-primary/15 text-primary-light
                px-3 py-1 text-xs font-semibold"
              >
                {seats.length} {seats.length === 1
                  ? 'Ticket'
                  : 'Tickets'}
              </span>
            </div>

            <div className="space-y-2">

              {seats.map(seat => (
                <div
                  key={seat._id || seat.id || seat}
                  className="flex items-center gap-3 p-3
                    rounded-xl border border-white/10
                    bg-background"
                >
                  <div className="w-9 h-9 rounded-lg
                    bg-primary/10 flex items-center
                    justify-center shrink-0"
                  >
                    <Ticket
                      size={19}
                      className="text-primary-light"
                    />
                  </div>

                  <div className="flex-1">

                    <p className="font-bold text-sm">
                      {seat.seatNumber || 'Reserved seat'}
                    </p>

                    <p className="text-xs text-muted mt-1">
                      {seat.section}
                    </p>

                  </div>

                  <p className="font-bold text-sm">
                    {seat.price !== undefined
                      ? formatCurrency(seat.price)
                      : ''}
                  </p>

                </div>
              ))}

            </div>

          </section>

          {/* INTERACTIVE PAYMENT METHODS */}

          
          <PaymentMethods
  details={paymentDetails}
  onChange={handlePaymentDetailsChange}
  disabled={busy || !active}
  error={paymentError}
  simulateFailure={simulateFailure}
  onSimulateFailureChange={setSimulateFailure}
  amount={reservation.totalPrice}
  reservationId={reservationId}
  expiresAt={reservation.expiresAt}
  remaining={remaining}
/>

        </div>

        {/* ORDER SUMMARY */}

        <aside className="glass-panel p-5
          lg:sticky lg:top-24"
        >

          <h2 className="text-lg font-extrabold">
            Order Summary
          </h2>

          <div className="space-y-4 py-5 my-4
            border-y border-white/10"
          >

            <div className="flex justify-between text-sm">
              <span className="text-muted">
                Tickets
              </span>

              <span>{seats.length}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted">
                Subtotal
              </span>

              <span>
                {formatCurrency(reservation.totalPrice)}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted">
                Additional fees
              </span>

              <span>{formatCurrency(0)}</span>
            </div>

            <div className="flex justify-between
              gap-3 text-sm"
            >
              <span className="text-muted">
                Payment method
              </span>

              <span className="text-right
                text-primary-light font-semibold"
              >
                {selectedMethod}
              </span>
            </div>

          </div>

          <div className="flex items-center
            justify-between gap-3 mb-5"
          >
            <span className="font-bold">
              Total payable
            </span>

            <span className="text-2xl font-extrabold">
              {formatCurrency(reservation.totalPrice)}
            </span>
          </div>

          {active ? (
            <>

              <motion.button
                type="button"
                whileTap={busy ? undefined : { scale: 0.97 }}
                disabled={busy}
                onClick={handlePayment}
                className="btn-primary w-full
                  justify-center disabled:opacity-50"
              >
                {busy ? (
                  <>
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                    Processing...
                  </>
                ) : (
                  <>
                    <LockKeyhole size={17} />

                    Pay {formatCurrency(
                      reservation.totalPrice
                    )}
                  </>
                )}
              </motion.button>

              <button
                type="button"
                disabled={busy}
                onClick={handleCancel}
                className="btn-secondary w-full
                  justify-center mt-3"
              >
                Cancel Reservation
              </button>

            </>
          ) : (
            <Link
              to={
                reservation.status === 'CONFIRMED'
                  ? '/my-bookings'
                  : `/events/${eventId}/seats`
              }
              className="btn-primary w-full justify-center"
            >
              {reservation.status === 'CONFIRMED'
                ? 'View My Bookings'
                : 'Select Seats Again'}
            </Link>
          )}

          <div className="flex items-center gap-3
            text-xs text-muted mt-5"
          >
            <ShieldCheck
              size={20}
              className="text-success shrink-0"
            />

            Server-validated pricing and atomic
            booking confirmation.
          </div>

          <p className="text-center text-xs text-muted mt-4">
            Simulated payment · No real charges
          </p>

        </aside>

      </div>

      {/* PAYMENT PROCESSING OVERLAY */}

      <AnimatePresence>

        {processing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100]
              bg-black/80 backdrop-blur-md
              flex items-center justify-center p-5"
          >

            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm
                rounded-2xl border border-primary/30
                bg-surface p-8 text-center glow-panel"
            >

              <div className="relative w-24 h-24
                mx-auto mb-6"
              >

                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: 'linear',
                  }}
                  className="absolute inset-0
                    rounded-full border-2
                    border-primary/15
                    border-t-primary-light
                    border-r-primary"
                />

                <div className="absolute inset-3
                  rounded-full bg-primary/15
                  flex items-center justify-center"
                >
                  <CreditCard
                    size={30}
                    className="text-primary-light"
                  />
                </div>

              </div>

              <p className="text-[10px] font-bold
                tracking-[0.2em] text-primary-light mb-3"
              >
                DEMO PAYMENT
              </p>

              <h2 className="text-2xl font-extrabold">
                Processing payment
              </h2>

              <p className="text-sm text-muted mt-3">
                Confirming your reservation.
                Please do not close this page.
              </p>

              <div className="rounded-xl bg-background
                border border-white/10 p-4 mt-6"
              >
                <p className="text-xs text-muted">
                  {selectedMethod}
                </p>

                <p className="text-2xl font-extrabold mt-2">
                  {formatCurrency(reservation.totalPrice)}
                </p>
              </div>

              <div className="h-1.5 rounded-full
                bg-white/10 overflow-hidden mt-6"
              >
                <motion.div
                  animate={{
                    x: ['-100%', '250%'],
                  }}
                  transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="h-full w-1/2 rounded-full
                    bg-gradient-to-r
                    from-primary to-primary-light"
                />
              </div>

              <div className="flex items-center
                justify-center gap-2
                text-xs text-muted mt-5"
              >
                <ShieldCheck
                  size={16}
                  className="text-success"
                />

                Secure booking confirmation
              </div>

            </motion.div>

          </motion.div>
        )}

      </AnimatePresence>

    </div>
  );
}