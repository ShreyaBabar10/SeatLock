import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  ShieldCheck,
  Zap,
  Armchair,
  RefreshCw,
  AlertCircle,
  LayoutDashboard,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';

import {
  eventAPI,
  getErrorMessage,
} from '../services/api';

import {
  formatCurrency,
  formatDate,
  formatTime,
} from '../utils/formatters';

import socket from '../services/socket';

const fallbackImage =
  'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=1800&q=85';

export default function EventDetails() {
  const { eventId } = useParams();
  const { isAdmin } = useAuth();

  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState('');
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [reload, setReload] = useState(0);

  const loadSeats = useCallback(async () => {
    try {
      const response = await eventAPI.getSeats(eventId);
      const data = response.data.data;

      const list = Array.isArray(data)
        ? data
        : data?.seats;

      if (!Array.isArray(list)) {
        throw new Error('Invalid seat inventory response');
      }

      setSeats(list);
      setInventoryError('');

    } catch (err) {
      setInventoryError(getErrorMessage(err));
    } finally {
      setInventoryLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      setLoading(true);
      setError('');
      setEvent(null);

      try {
        const response = await eventAPI.getById(eventId);

        if (active) {
          const data = response.data.data;
          const result = data?.event || data;

          if (!result?.title) {
            throw new Error('Invalid event response');
          }

          setEvent(result);
        }

      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      active = false;
    };

  }, [eventId, reload]);

  useEffect(() => {
    setInventoryLoading(true);
    setSeats([]);

    function handleConnect() {
      setConnected(true);
      socket.emit('event:join', eventId);
    }

    function handleJoined(data) {
      if (String(data.eventId) === String(eventId)) {
        loadSeats();
      }
    }

    function handleDisconnect() {
      setConnected(false);
    }

    function handleUpdate(data) {
      if (String(data.eventId) === String(eventId)) {
        loadSeats();
      }
    }

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('event:joined', handleJoined);
    socket.on('seats:updated', handleUpdate);

    if (socket.connected) {
      handleConnect();
    } else {
      socket.connect();
    }

    loadSeats();

    // Periodic refresh also covers missed socket notifications.
    const interval = setInterval(loadSeats, 15000);

    return () => {
      clearInterval(interval);

      if (socket.connected) {
        socket.emit('event:leave', eventId);
      }

      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('event:joined', handleJoined);
      socket.off('seats:updated', handleUpdate);

      socket.disconnect();
    };

  }, [eventId, loadSeats]);

  if (loading) {
    return (
      <div className="page-container py-12 space-y-6">
        <div className="skeleton h-96 rounded-3xl" />
        <div className="skeleton h-10 w-1/2" />
        <div className="skeleton h-6 w-1/3" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="page-container py-20">

        <div className="glass-panel text-center p-12">

          <AlertCircle
            size={44}
            className="mx-auto text-red-400 mb-5"
          />

          <h2 className="text-2xl font-bold">
            Unable to load event
          </h2>

          <p className="text-muted mt-4">
            {error || 'Event not found'}
          </p>

          <div className="flex justify-center gap-4 mt-7">

            <Link to="/events" className="btn-secondary">
              Back to Events
            </Link>

            <button
              onClick={() => setReload((value) => value + 1)}
              className="btn-primary"
            >
              <RefreshCw size={17} />
              Retry
            </button>

          </div>
        </div>
      </div>
    );
  }

  const availableSeats = seats.filter(
    (seat) => seat.status === 'AVAILABLE'
  );

  const heldSeats = seats.filter(
    (seat) => seat.status === 'HELD'
  );

  const bookedSeats = seats.filter(
    (seat) => seat.status === 'BOOKED'
  );

  const inventoryReady =
    !inventoryLoading && !inventoryError;

  const startingPrice = availableSeats.length
    ? Math.min(...availableSeats.map((seat) => seat.price))
    : event.price;

  const sections = ['STANDARD', 'PREMIUM', 'VIP'];

  const soldOut =
    inventoryReady && availableSeats.length === 0;

  const eventEnded =
    new Date(event.eventDate).getTime() <= Date.now();

  return (
    <div className="page-container py-8 md:py-12">

      <Link
        to="/events"
        className="inline-flex items-center gap-2
          text-muted hover:text-white transition-colors mb-7"
      >
        <ArrowLeft size={18} />
        Back to Events
      </Link>

      {/* Event Banner */}

      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative min-h-[440px] rounded-3xl
          overflow-hidden border border-white/10 isolate
          flex items-end"
      >
        <img
          src={event.bannerUrl || event.imageUrl || fallbackImage}
          alt={event.title}
          className="absolute inset-0 w-full h-full
            object-cover -z-20"
        />

        <div className="absolute inset-0 -z-10
          bg-gradient-to-t from-background
          via-background/55 to-transparent"
        />

        <div className="p-7 md:p-12 w-full">

          <div className="flex flex-wrap gap-3 mb-5">

            <span className="rounded-full bg-primary
              px-4 py-2 text-xs font-bold"
            >
              {event.category}
            </span>

            {event.isFeatured && (
              <span className="rounded-full bg-white/10
                backdrop-blur-md border border-white/20
                px-4 py-2 text-xs font-bold"
              >
                Featured Event
              </span>
            )}

          </div>

          <h1 className="text-4xl md:text-6xl
            lg:text-7xl font-extrabold max-w-4xl"
          >
            {event.title}
          </h1>

          <div className="flex flex-wrap gap-x-6 gap-y-3
            text-sm text-gray-300 mt-6"
          >
            <span className="flex items-center gap-2">
              <CalendarDays size={19} />
              {formatDate(event.eventDate)}
            </span>

            <span className="flex items-center gap-2">
              <Clock3 size={19} />
              {formatTime(event.eventDate)}
            </span>

            <span className="flex items-center gap-2">
              <MapPin size={19} />
              {event.venue}, {event.city}
            </span>

          </div>
        </div>
      </motion.section>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_370px]
        gap-8 mt-10 items-start"
      >
        {/* Event Information */}

        <div className="space-y-8">

          <section className="glass-panel p-7">

            <h2 className="text-2xl font-extrabold mb-5">
              About the event
            </h2>

            <p className="text-muted leading-8 whitespace-pre-line">
              {event.description}
            </p>

          </section>

          <section className="glass-panel p-7">

            <div className="flex flex-wrap items-center
              justify-between gap-3 mb-6"
            >
              <h2 className="text-2xl font-extrabold">
                Seat availability
              </h2>

              <span className={`flex items-center gap-2 text-xs
                font-semibold ${
                  connected ? 'text-success' : 'text-muted'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${
                  connected
                    ? 'bg-success animate-pulse'
                    : 'bg-muted'
                }`} />

                {connected ? 'Live updates' : 'Periodic refresh'}
              </span>
            </div>

            {inventoryLoading ? (
              <div className="skeleton h-28" />
            ) : inventoryError ? (
              <div className="rounded-xl bg-red-500/10
                border border-red-500/20 p-5"
              >
                <p className="text-sm text-red-400">
                  {inventoryError}
                </p>

                <button
                  onClick={loadSeats}
                  className="btn-secondary mt-4"
                >
                  <RefreshCw size={16} />
                  Refresh Availability
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3">

                  {[
                    {
                      label: 'Available',
                      value: availableSeats.length,
                      color: 'text-success',
                    },
                    {
                      label: 'On Hold',
                      value: heldSeats.length,
                      color: 'text-warning',
                    },
                    {
                      label: 'Booked',
                      value: bookedSeats.length,
                      color: 'text-muted',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-background
                        border border-white/10 p-4 text-center"
                    >
                      <p className={`text-3xl font-extrabold
                        ${item.color}`}
                      >
                        {item.value}
                      </p>

                      <p className="text-xs text-muted mt-2">
                        {item.label}
                      </p>
                    </div>
                  ))}

                </div>

                <div className="h-2.5 flex rounded-full
                  overflow-hidden bg-background mt-6"
                >
                  {[
                    [availableSeats.length, 'bg-success'],
                    [heldSeats.length, 'bg-warning'],
                    [bookedSeats.length, 'bg-booked'],
                  ].map(([count, color], index) => (
                    <div
                      key={index}
                      className={`${color} transition-all`}
                      style={{
                        width: `${
                          seats.length
                            ? (count / seats.length) * 100
                            : 0
                        }%`,
                      }}
                    />
                  ))}
                </div>
              </>
            )}

          </section>

          {/* Seat Categories */}

          <section className="glass-panel p-7">

            <h2 className="text-2xl font-extrabold mb-6">
              Seating options
            </h2>

            {inventoryLoading ? (
              <div className="skeleton h-24" />
            ) : inventoryError ? (
              <p className="text-muted">
                Seating information is temporarily unavailable.
              </p>
            ) : (
              <div className="space-y-3">

                {sections.map((section) => {
                  const sectionSeats = seats.filter(
                    (seat) => seat.section === section
                  );

                  if (!sectionSeats.length) return null;

                  const available = sectionSeats.filter(
                    (seat) => seat.status === 'AVAILABLE'
                  ).length;

                  const price = Math.min(
                    ...sectionSeats.map((seat) => seat.price)
                  );

                  return (
                    <div
                      key={section}
                      className="flex items-center justify-between
                        gap-4 p-4 rounded-xl border border-white/10
                        bg-background"
                    >
                      <div className="flex items-center gap-4">

                        <div className="w-11 h-11 rounded-xl
                          bg-primary/15 flex items-center justify-center"
                        >
                          <Armchair
                            size={21}
                            className="text-primary-light"
                          />
                        </div>

                        <div>
                          <p className="font-bold">
                            {section}
                          </p>

                          <p className="text-xs text-muted mt-1">
                            {available} seats available
                          </p>
                        </div>
                      </div>

                      <p className="font-extrabold">
                        {formatCurrency(price)}
                      </p>
                    </div>
                  );
                })}

              </div>
            )}
          </section>

        </div>

        {/* Booking Sidebar */}

        <aside className="glass-panel p-7 lg:sticky lg:top-28">

          <p className="text-sm text-muted">
            Starting from
          </p>

          <div className="flex items-end gap-2 mt-2">

            <h2 className="text-4xl font-extrabold">
              {formatCurrency(startingPrice)}
            </h2>

            <span className="text-sm text-muted mb-1">
              / seat
            </span>

          </div>

          <div className="border-y border-white/10
            py-6 my-6 space-y-5"
          >
            <div className="flex gap-3">

              <CalendarDays
                size={21}
                className="text-primary-light shrink-0"
              />

              <div>
                <p className="font-semibold">
                  {formatDate(event.eventDate)}
                </p>

                <p className="text-sm text-muted mt-1">
                  {formatTime(event.eventDate)}
                </p>
              </div>

            </div>

            <div className="flex gap-3">

              <MapPin
                size={21}
                className="text-primary-light shrink-0"
              />

              <div>
                <p className="font-semibold">
                  {event.venue}
                </p>

                <p className="text-sm text-muted mt-1">
                  {event.city}
                </p>
              </div>

            </div>

            <div className="flex gap-3">

              <Ticket
                size={21}
                className="text-primary-light shrink-0"
              />

              <div>
                <p className="font-semibold">
                  Digital Ticket
                </p>

                <p className="text-sm text-muted mt-1">
                  QR-based ticket issued after booking
                </p>
              </div>

            </div>
          </div>

          {/* Role-Based Booking Action */}

          {isAdmin ? (
            <div className="space-y-4">

              <div className="rounded-xl border
                border-primary/20 bg-primary/10 p-4"
              >
                <div className="flex items-center gap-2
                  text-primary-light font-semibold text-sm"
                >
                  <ShieldCheck size={18} />
                  Administrator View
                </div>

                <p className="text-xs text-muted mt-2 leading-relaxed">
                  You can monitor event details and live seat
                  availability. Ticket reservations are available
                  to customer accounts only.
                </p>
              </div>

              <Link
                to="/admin"
                className="btn-primary w-full justify-center"
              >
                <LayoutDashboard size={18} />
                Admin Dashboard
                <ArrowRight size={18} />
              </Link>

            </div>
          ) : soldOut || eventEnded ? (
            <button
              disabled
              className="btn-primary w-full opacity-50
                cursor-not-allowed justify-center"
            >
              {eventEnded
                ? 'Event Closed'
                : 'No Seats Available'}
            </button>
          ) : (
            <Link
              to={`/events/${eventId}/seats`}
              className="btn-primary w-full justify-center"
            >
              Select Seats
              <ArrowRight size={19} />
            </Link>
          )}

          <div className="space-y-4 mt-6">

            <div className="flex gap-2 items-center
              text-xs text-muted"
            >
              <ShieldCheck
                size={17}
                className="text-success shrink-0"
              />
              Concurrency-safe seat reservation
            </div>

            <div className="flex gap-2 items-center
              text-xs text-muted"
            >
              <Clock3
                size={17}
                className="text-warning shrink-0"
              />
              5-minute checkout reservation
            </div>

            <div className="flex gap-2 items-center
              text-xs text-muted"
            >
              <Zap
                size={17}
                className="text-primary-light shrink-0"
              />
              Real-time availability updates
            </div>

          </div>
        </aside>
      </div>
    </div>
  );
}