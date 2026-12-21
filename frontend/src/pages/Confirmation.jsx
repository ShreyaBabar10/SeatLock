import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  CheckCircle2,
  Ticket,
  Download,
  CalendarDays,
  MapPin,
  LoaderCircle,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

import {
  bookingAPI,
  ticketAPI,
  getErrorMessage,
} from '../services/api';

import {
  formatCurrency,
  formatDate,
} from '../utils/formatters';

export default function Confirmation() {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [ticket, setTicket] = useState(null);

  const [loading, setLoading] = useState(true);
  const [ticketLoading, setTicketLoading] = useState(true);

  const [error, setError] = useState('');
  const [ticketError, setTicketError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadBooking() {
      setLoading(true);
      setError('');

      try {
        const response =
          await bookingAPI.getById(bookingId);

        if (active) {
          const data = response.data.data;
          setBooking(data.booking || data);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBooking();

    return () => {
      active = false;
    };
  }, [bookingId]);

  useEffect(() => {
    if (!booking || booking.status !== 'CONFIRMED') return;

    let active = true;
    let timeout;
    let attempts = 0;

    setTicketLoading(true);
    setTicketError('');

    async function pollTicket() {
      if (!active) return;

      attempts++;

      try {
        const response =
          await ticketAPI.getByBooking(bookingId);

        if (!active) return;

        const body = response.data;

        const result =
          body.data?.ticket || body.data;

        if (
          body.status === 'READY' ||
          result?.ticketReference
        ) {
          setTicket(result);
          setTicketLoading(false);
          return;
        }

        if (attempts >= 30) {
          setTicketLoading(false);
          setTicketError(
            'Ticket generation is taking longer than expected. Your booking is still confirmed.'
          );
          return;
        }

        timeout = setTimeout(pollTicket, 2000);

      } catch (err) {
        if (!active) return;

        if (
          attempts < 30 &&
          (!err.response || err.response.status >= 500)
        ) {
          timeout = setTimeout(pollTicket, 3000);
          return;
        }

        setTicketError(getErrorMessage(err));
        setTicketLoading(false);
      }
    }

    pollTicket();

    return () => {
      active = false;
      clearTimeout(timeout);
    };

  }, [bookingId, booking, reload]);

  if (loading) {
    return (
      <div className="page-container py-20">
        <div className="skeleton h-96 max-w-2xl mx-auto" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="page-container py-20 text-center">
        <AlertCircle
          size={45}
          className="mx-auto text-red-400 mb-5"
        />

        <h1 className="text-3xl font-bold">
          Unable to load booking
        </h1>

        <p className="text-muted mt-4">{error}</p>

        <Link
          to="/my-bookings"
          className="btn-primary mt-7"
        >
          My Bookings
        </Link>
      </div>
    );
  }

  const event = booking.event;
  const seats = booking.seats || [];
  const confirmed = booking.status === 'CONFIRMED';

  return (
    <div className="page-container py-12 md:py-16">

      {/* Success animation */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-10"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 160,
            damping: 12,
          }}
          className="w-24 h-24 mx-auto rounded-full
            bg-success/15 border border-success/40
            flex items-center justify-center
            shadow-[0_0_60px_rgba(36,201,154,0.25)]"
        >
          {confirmed
            ? <CheckCircle2 size={52} className="text-success" />
            : <AlertCircle size={52} className="text-warning" />}
        </motion.div>

        <p className="text-xs font-bold tracking-[0.2em]
          text-success mt-7 mb-3"
        >
          STEP 03 / BOOKING STATUS
        </p>

        <h1 className="text-4xl md:text-6xl font-extrabold">
          {confirmed
            ? 'You’re going!'
            : `Booking ${booking.status}`}
        </h1>

        <p className="text-muted mt-4">
          {confirmed
            ? 'Your booking is confirmed. Get ready for an unforgettable experience.'
            : 'Review your booking information below.'}
        </p>
      </motion.div>

      <div className="grid lg:grid-cols-[1fr_360px]
        max-w-5xl mx-auto gap-6 items-start"
      >
        {/* Digital ticket */}

        <motion.section
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative overflow-hidden rounded-3xl
            border border-primary/40 bg-surface
            shadow-[0_0_45px_rgba(121,88,237,0.15)]"
        >
          <div className="relative h-52 overflow-hidden">

            <img
              src={event?.imageUrl ||
                'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1000&q=80'}
              alt={event?.title || 'Event'}
              className="w-full h-full object-cover"
            />

            <div className="absolute inset-0
              bg-gradient-to-t from-surface
              via-black/20 to-transparent"
            />

            <div className="absolute top-5 left-5
              flex items-center gap-2 rounded-full
              bg-black/50 backdrop-blur-md px-4 py-2"
            >
              <Ticket size={17} className="text-primary-light" />
              <span className="font-bold text-sm">SeatLock</span>
            </div>

            <h2 className="absolute bottom-5 left-6
              right-6 text-3xl font-extrabold"
            >
              {event?.title}
            </h2>
          </div>

          <div className="p-6">

            <div className="grid sm:grid-cols-2 gap-5">

              <div>
                <p className="text-xs text-muted mb-2">DATE</p>

                <p className="flex items-center gap-2 font-bold">
                  <CalendarDays size={17} />
                  {event?.eventDate
                    ? formatDate(event.eventDate)
                    : '—'}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-2">VENUE</p>

                <p className="flex items-center gap-2 font-bold">
                  <MapPin size={17} />
                  {event?.venue}, {event?.city}
                </p>
              </div>

            </div>

            <div className="mt-6">
              <p className="text-xs text-muted mb-3">YOUR SEATS</p>

              <div className="flex flex-wrap gap-2">
                {seats.map((seat) => (
                  <span
                    key={seat._id || seat.id || seat}
                    className="rounded-lg bg-primary/15
                      border border-primary/30 px-3 py-2
                      text-sm text-primary-light font-bold"
                  >
                    {seat.seatNumber || seat}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <p className="text-xs text-muted">
                BOOKING REFERENCE
              </p>

              <p className="font-mono text-sm
                break-all mt-2"
              >
                {booking.bookingReference}
              </p>
            </div>
          </div>

          {/* Ticket perforation */}

          <div className="relative border-t-2 border-dashed
            border-white/15 mx-5"
          >
            <div className="absolute -left-9 -top-4
              w-8 h-8 rounded-full bg-background"
            />

            <div className="absolute -right-9 -top-4
              w-8 h-8 rounded-full bg-background"
            />
          </div>

          <div className="p-7 text-center">

            {!confirmed ? (
              <p className="text-warning">
                Ticket is unavailable for this booking status.
              </p>
            ) : ticketLoading ? (
              <div className="py-8">

                <LoaderCircle
                  size={40}
                  className="animate-spin mx-auto
                    text-primary-light mb-5"
                />

                <h3 className="font-bold">
                  Generating your digital ticket
                </h3>

                <p className="text-sm text-muted mt-3">
                  Your booking is confirmed. The ticket worker
                  is preparing your QR code.
                </p>

              </div>
            ) : ticket?.qrCode ? (
              <>
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-block p-3 bg-white
                    rounded-2xl shadow-lg"
                >
                  <img
                    src={ticket.qrCode}
                    alt="Digital ticket QR code"
                    className="w-48 h-48"
                  />
                </motion.div>

                <p className="text-xs text-muted
                  break-all mt-5"
                >
                  {ticket.ticketReference}
                </p>

                <a
                  href={ticket.qrCode}
                  download={`${ticket.ticketReference}.png`}
                  className="btn-secondary mt-6"
                >
                  <Download size={18} />
                  Download QR Ticket
                </a>
              </>
            ) : (
              <>
                <AlertCircle
                  size={35}
                  className="mx-auto text-warning mb-4"
                />

                <p className="text-sm text-muted">
                  {ticketError || 'QR ticket is not available.'}
                </p>

                <button
                  onClick={() => setReload((value) => value + 1)}
                  className="btn-secondary mt-5"
                >
                  <RefreshCw size={17} />
                  Check Ticket Again
                </button>
              </>
            )}

          </div>
        </motion.section>

        {/* Booking details */}

        <aside className="glass-panel p-6">

          <h2 className="text-xl font-extrabold">
            Booking Details
          </h2>

          <div className="space-y-5 mt-6">

            <div className="flex justify-between text-sm">
              <span className="text-muted">Status</span>
              <span className={confirmed
                ? 'text-success font-bold'
                : 'text-warning font-bold'}
              >
                {booking.status}
              </span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted">Tickets</span>
              <span>{seats.length}</span>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-muted">Payment</span>
              <span>
                {booking.paymentId?.status || '—'}
              </span>
            </div>

            <div className="border-t border-white/10 pt-5
              flex justify-between items-center"
            >
              <span className="font-bold">Total</span>

              <span className="text-2xl font-extrabold">
                {formatCurrency(booking.totalPrice)}
              </span>
            </div>
          </div>

          <Link
            to="/my-bookings"
            className="btn-primary w-full justify-center mt-7"
          >
            My Bookings
            <ArrowRight size={18} />
          </Link>

          <Link
            to="/events"
            className="btn-secondary w-full justify-center mt-3"
          >
            Explore More Events
          </Link>

          <div className="flex items-center gap-3
            text-xs text-muted mt-6"
          >
            <ShieldCheck
              size={22}
              className="text-success shrink-0"
            />

            Your booking is stored securely in SeatLock.
          </div>

        </aside>
      </div>
    </div>
  );
}