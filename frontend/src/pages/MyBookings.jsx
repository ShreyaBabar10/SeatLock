import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  Ticket,
  CalendarDays,
  MapPin,
  ArrowRight,
  Search,
  RefreshCw,
  CheckCircle2,
  Wallet,
  AlertCircle,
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

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ticketWarning, setTicketWarning] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadBookings() {
      setLoading(true);
      setError('');
      setTicketWarning('');

      try {
        const [bookingResult, ticketResult] =
          await Promise.allSettled([
            bookingAPI.getAll(),
            ticketAPI.getAll(),
          ]);

        if (!active) return;

        if (bookingResult.status === 'rejected') {
          throw bookingResult.reason;
        }

        const data = bookingResult.value.data.data;

        const bookingList = Array.isArray(data)
          ? data
          : data?.bookings;

        if (!Array.isArray(bookingList)) {
          throw new Error('Invalid booking response');
        }

        setBookings(bookingList);

        if (ticketResult.status === 'fulfilled') {
          const ticketData = ticketResult.value.data.data;

          setTickets(
            Array.isArray(ticketData)
              ? ticketData
              : ticketData?.tickets || []
          );
        } else {
          setTickets([]);
          setTicketWarning(
            'Ticket status could not be refreshed.'
          );
        }

      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBookings();

    return () => {
      active = false;
    };
  }, [reload]);

  const confirmed = bookings.filter(
    (booking) => booking.status === 'CONFIRMED'
  );

  const totalSpent = confirmed.reduce(
    (sum, booking) => sum + booking.totalPrice,
    0
  );

  const ticketCount = confirmed.reduce(
    (sum, booking) => sum + (booking.seats?.length || 0),
    0
  );

  const filteredBookings = bookings.filter((booking) => {
    const matchesFilter =
      filter === 'ALL' || booking.status === filter;

    const query = search.trim().toLowerCase();

    const matchesSearch = [
      booking.event?.title,
      booking.bookingReference,
      booking.event?.city,
    ].some((value) =>
      String(value || '').toLowerCase().includes(query)
    );

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="page-container py-12">

      <div className="flex flex-wrap items-end
        justify-between gap-5 mb-9"
      >
        <div>
          <p className="text-primary-light text-xs
            font-bold tracking-[0.2em] mb-3"
          >
            YOUR EXPERIENCES
          </p>

          <h1 className="text-4xl md:text-5xl font-extrabold">
            My Bookings
          </h1>

          <p className="text-muted mt-4">
            Manage your bookings and access digital tickets.
          </p>
        </div>

        <Link to="/events" className="btn-primary">
          Explore Events
          <ArrowRight size={18} />
        </Link>
      </div>

      {/* Personal booking statistics */}

      <div className="grid sm:grid-cols-3 gap-5 mb-9">

        {[
          {
            icon: CheckCircle2,
            label: 'Confirmed Bookings',
            value: confirmed.length,
          },
          {
            icon: Ticket,
            label: 'Seats Booked',
            value: ticketCount,
          },
          {
            icon: Wallet,
            label: 'Confirmed Booking Value',
            value: formatCurrency(totalSpent),
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div key={item.label} className="glass-panel p-6">

              <div className="w-12 h-12 rounded-xl
                bg-primary/15 flex items-center justify-center"
              >
                <Icon size={24} className="text-primary-light" />
              </div>

              <p className="text-muted text-sm mt-5">
                {item.label}
              </p>

              <p className="text-3xl font-extrabold mt-2">
                {loading || error ? '—' : item.value}
              </p>

            </div>
          );
        })}

      </div>

      {/* Filters */}

      <div className="glass-panel p-4 mb-7 flex
        flex-wrap items-center gap-4"
      >
        <div className="relative flex-1 min-w-48">

          <Search
            size={18}
            className="absolute left-4 top-1/2
              -translate-y-1/2 text-muted"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your bookings..."
            aria-label="Search bookings"
            className="input-field w-full pl-12"
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="input-field"
          aria-label="Booking status"
        >
          <option value="ALL">All Bookings</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="REFUNDED">Refunded</option>
        </select>

        <button
          onClick={() => setReload((value) => value + 1)}
          className="btn-secondary"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {ticketWarning && (
        <p className="text-warning text-sm mb-5">
          {ticketWarning}
        </p>
      )}

      {loading ? (
        <div className="space-y-5">
          <div className="skeleton h-48" />
          <div className="skeleton h-48" />
        </div>
      ) : error ? (
        <div className="glass-panel p-12 text-center">

          <AlertCircle
            size={40}
            className="mx-auto text-red-400 mb-4"
          />

          <h2 className="text-xl font-bold">
            Unable to load bookings
          </h2>

          <p className="text-muted mt-3">{error}</p>

          <button
            onClick={() => setReload((value) => value + 1)}
            className="btn-secondary mt-6"
          >
            Try Again
          </button>

        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="glass-panel p-16 text-center">

          <Ticket
            size={48}
            className="mx-auto text-primary-light mb-5"
          />

          <h2 className="text-2xl font-extrabold">
            No bookings found
          </h2>

          <p className="text-muted mt-3">
            Your next live experience is waiting.
          </p>

          <Link to="/events" className="btn-primary mt-7">
            Discover Events
          </Link>

        </div>
      ) : (
        <div className="space-y-5">

          {filteredBookings.map((booking, index) => {
            const id = booking._id || booking.id;
            const event = booking.event;

            const issuedTicket = tickets.find((ticket) =>
              String(
                ticket.booking?._id ||
                ticket.booking?.id ||
                ticket.booking
              ) === String(id)
            );

            return (
              <motion.article
                key={id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: Math.min(index * 0.07, 0.4),
                }}
                className="glass-panel overflow-hidden
                  flex flex-col md:flex-row"
              >
                <img
                  src={event?.imageUrl ||
                    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&q=80'}
                  alt={event?.title || 'Event'}
                  className="w-full md:w-56 h-48 md:h-auto
                    object-cover"
                />

                <div className="flex-1 p-6">

                  <div className="flex flex-wrap gap-2 mb-3">

                    <span className={`text-xs font-bold
                      rounded-full px-3 py-1.5 ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-success/15 text-success'
                          : 'bg-warning/15 text-warning'
                      }`}
                    >
                      {booking.status}
                    </span>

                    {booking.status === 'CONFIRMED' && (
                      <span className="text-xs font-bold
                        rounded-full px-3 py-1.5
                        bg-primary/15 text-primary-light"
                      >
                        {issuedTicket
                          ? `Ticket ${issuedTicket.status}`
                          : ticketWarning
                            ? 'Ticket status unavailable'
                            : 'Ticket pending'}
                      </span>
                    )}

                  </div>

                  <h2 className="text-2xl font-extrabold">
                    {event?.title || 'Event Booking'}
                  </h2>

                  <div className="flex flex-wrap gap-4
                    text-sm text-muted mt-4"
                  >
                    {event?.eventDate && (
                      <span className="flex items-center gap-2">
                        <CalendarDays size={16} />
                        {formatDate(event.eventDate)}
                      </span>
                    )}

                    <span className="flex items-center gap-2">
                      <MapPin size={16} />
                      {event?.venue}, {event?.city}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-4">
                    {(booking.seats || []).map((seat) => (
                      <span
                        key={seat._id || seat.id || seat}
                        className="rounded-lg bg-background
                          border border-white/10 px-3 py-1.5
                          text-xs font-bold"
                      >
                        {seat.seatNumber || seat}
                      </span>
                    ))}
                  </div>

                  <p className="text-xs text-muted
                    break-all mt-4"
                  >
                    Ref: {booking.bookingReference}
                  </p>

                </div>

                <div className="p-6 md:w-56
                  border-t md:border-t-0 md:border-l
                  border-white/10 flex flex-col justify-center"
                >
                  <p className="text-xs text-muted">
                    Booking value
                  </p>

                  <p className="text-2xl font-extrabold mt-2">
                    {formatCurrency(booking.totalPrice)}
                  </p>

                  <Link
                    to={`/confirmation/${id}`}
                    className="btn-primary justify-center mt-5"
                  >
                    <Ticket size={17} />
                    View Booking
                  </Link>

                </div>
              </motion.article>
            );
          })}

        </div>
      )}

    </div>
  );
}