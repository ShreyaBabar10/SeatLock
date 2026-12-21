import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Link,
  useNavigate,
  useParams,
} from 'react-router-dom';

import { motion, AnimatePresence } from 'framer-motion';

import {
  ArrowLeft,
  ArrowRight,
  Armchair,
  Clock3,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  X,
  MapPin,
} from 'lucide-react';

import SeatMap from '../components/booking/SeatMap';

import {
  eventAPI,
  reservationAPI,
  getErrorMessage,
} from '../services/api';

import socket from '../services/socket';

import {
  formatCurrency,
  formatDate,
  createIdempotencyKey,
} from '../utils/formatters';

const MAX_SEATS = 10;

const getId = (seat) => String(seat.id || seat._id);

export default function SeatSelection() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [connected, setConnected] = useState(false);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [section, setSection] = useState('ALL');

  const requestRef = useRef(null);
  const submittingRef = useRef(false);
  const refreshVersion = useRef(0);

  const refreshSeats = useCallback(async () => {
    const version = ++refreshVersion.current;

    try {
      const response = await eventAPI.getSeats(eventId);
      const data = response.data.data;

      const list = Array.isArray(data)
        ? data
        : data?.seats;

      if (!Array.isArray(list)) {
        throw new Error('Invalid seat inventory response');
      }

      if (version !== refreshVersion.current) return;

      setSeats(list);
      setError('');

    } catch (err) {
      if (version === refreshVersion.current) {
        setError(getErrorMessage(err));
      }
    }

  }, [eventId]);

  useEffect(() => {
    let active = true;

    async function loadPage() {
      setLoading(true);
      setError('');
      setEvent(null);
      setSelectedIds([]);
      requestRef.current = null;

      try {
        const response = await eventAPI.getById(eventId);

        if (active) {
          const data = response.data.data;
          setEvent(data?.event || data);

          await refreshSeats();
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

    loadPage();

    return () => {
      active = false;
      refreshVersion.current++;
    };

  }, [eventId, refreshSeats]);

  useEffect(() => {

    function handleConnect() {
      setConnected(true);
      socket.emit('event:join', eventId);
    }

    function handleDisconnect() {
      setConnected(false);
    }

    function handleJoined(data) {
      if (String(data.eventId) === String(eventId)) {
        refreshSeats();
      }
    }

    function handleUpdate(data) {
      if (String(data.eventId) === String(eventId)) {
        refreshSeats();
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

    const interval = setInterval(refreshSeats, 15000);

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

  }, [eventId, refreshSeats]);

  // Remove seats taken by another customer before reservation.
  useEffect(() => {
    if (reserving || !seats.length) return;

    const availableIds = new Set(
      seats
        .filter((seat) => seat.status === 'AVAILABLE')
        .map(getId)
    );

    const invalid = selectedIds.some(
      (id) => !availableIds.has(id)
    );

    if (invalid) {
      setSelectedIds((previous) =>
        previous.filter((id) => availableIds.has(id))
      );

      setNotice(
        'Some selected seats are no longer available. Your selection has been updated.'
      );
    }

  }, [seats, selectedIds, reserving]);

  function toggleSeat(seat) {
    if (reserving || submittingRef.current) return;

    const id = getId(seat);

    setNotice('');

    if (selectedIds.includes(id)) {
      setSelectedIds((previous) =>
        previous.filter((value) => value !== id)
      );

      return;
    }

    if (seat.status !== 'AVAILABLE') return;

    if (selectedIds.length >= MAX_SEATS) {
      setNotice(`You can reserve up to ${MAX_SEATS} seats.`);
      return;
    }

    setSelectedIds((previous) => [...previous, id]);
  }

  const selectedSeats = seats.filter(
    (seat) => selectedIds.includes(getId(seat))
  );

  const total = selectedSeats.reduce(
    (sum, seat) => sum + seat.price,
    0
  );

  const availableCount = seats.filter(
    (seat) => seat.status === 'AVAILABLE'
  ).length;

  const visibleSeats =
    section === 'ALL'
      ? seats
      : seats.filter((seat) => seat.section === section);

  async function handleReserve() {
    if (
      submittingRef.current ||
      !selectedIds.length ||
      error
    ) return;

    submittingRef.current = true;
    setReserving(true);
    setNotice('');

    const seatIds = [...selectedIds].sort();

    const signature = JSON.stringify({
      eventId,
      seatIds,
    });

    // Preserve the key when retrying the same request.
    if (requestRef.current?.signature !== signature) {
      requestRef.current = {
        signature,
        key: createIdempotencyKey(),
      };
    }

    try {
      const response = await reservationAPI.create({
        eventId,
        seatIds,
        idempotencyKey: requestRef.current.key,
      });

      const reservation =
        response.data.data?.reservation;

      const reservationId =
        reservation?._id || reservation?.id;

      if (!reservationId) {
        throw new Error('Reservation response is invalid.');
      }

      navigate(`/checkout/${reservationId}`);

    } catch (err) {

      if (err.response?.status === 409) {
        requestRef.current = null;

        setNotice(
          'Your selection could not be reserved. Some seats may have been taken by another customer.'
        );

        await refreshSeats();

      } else {
        setNotice(getErrorMessage(err));
      }

    } finally {
      submittingRef.current = false;
      setReserving(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container py-12">
        <div className="skeleton h-12 w-1/2 mb-7" />
        <div className="skeleton h-[480px] rounded-3xl" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="page-container py-20">

        <div className="glass-panel p-12 text-center">

          <AlertCircle
            size={42}
            className="mx-auto text-red-400 mb-5"
          />

          <h2 className="text-2xl font-bold">
            Unable to load event
          </h2>

          <p className="text-muted mt-4">
            {error || 'Event not found'}
          </p>

          <Link to="/events" className="btn-primary mt-6">
            Back to Events
          </Link>

        </div>
      </div>
    );
  }

  return (
    <div className="page-container py-8 md:py-12">

      <Link
        to={`/events/${eventId}`}
        className="flex items-center gap-2 text-muted
          hover:text-white mb-6"
      >
        <ArrowLeft size={18} />
        Back to Event
      </Link>

      {/* Event Header */}

      <div className="flex flex-wrap items-center
        justify-between gap-5 mb-8"
      >
        <div>
          <p className="text-xs text-primary-light
            tracking-[0.2em] font-bold mb-3"
          >
            STEP 01 / SELECT YOUR SEATS
          </p>

          <h1 className="text-3xl md:text-5xl font-extrabold">
            {event.title}
          </h1>

          <p className="flex items-center gap-2
            text-muted text-sm mt-4"
          >
            <MapPin size={16} />
            {event.venue}, {event.city}
            · {formatDate(event.eventDate)}
          </p>
        </div>

        <div className="glass-panel px-5 py-4">

          <div className={`flex items-center gap-2 text-sm
            font-semibold ${
              connected ? 'text-success' : 'text-muted'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${
              connected
                ? 'bg-success animate-pulse'
                : 'bg-muted'
            }`} />

            {connected ? 'Live Availability' : 'Periodic Refresh'}
          </div>

          <p className="text-xs text-muted mt-2">
            {error
              ? 'Inventory unavailable'
              : `${availableCount} seats available`}
          </p>
        </div>
      </div>

      {/* Notifications */}

      <AnimatePresence>

        {(notice || error) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="alert"
            className="flex items-center gap-3 rounded-xl
              border border-warning/30 bg-warning/10
              text-warning p-4 mb-6"
          >
            <AlertCircle size={20} className="shrink-0" />

            <p className="flex-1 text-sm">
              {error || notice}
            </p>

            {error ? (
              <button
                onClick={refreshSeats}
                aria-label="Refresh inventory"
              >
                <RefreshCw size={19} />
              </button>
            ) : (
              <button
                onClick={() => setNotice('')}
                aria-label="Dismiss message"
              >
                <X size={19} />
              </button>
            )}
          </motion.div>
        )}

      </AnimatePresence>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]
        gap-7 items-start"
      >
        {/* Seat Map Area */}

        <div className="min-w-0">

          <div className="flex flex-wrap gap-3 mb-5">

            {['ALL', 'STANDARD', 'PREMIUM', 'VIP'].map(
              (item) => (
                <button
                  key={item}
                  onClick={() => setSection(item)}
                  className={`rounded-xl px-4 py-2.5
                    text-xs font-bold border transition-all ${
                      section === item
                        ? 'bg-primary border-primary'
                        : 'bg-surface border-white/10 text-muted hover:text-white'
                    }`}
                >
                  {item === 'ALL' ? 'All Sections' : item}
                </button>
              )
            )}

          </div>

          <SeatMap
            seats={visibleSeats}
            selectedIds={selectedIds}
            onToggle={toggleSeat}
            disabled={reserving || Boolean(error)}
          />

          {/* Section Pricing */}

          <div className="grid grid-cols-3 gap-3 mt-5">

            {['STANDARD', 'PREMIUM', 'VIP'].map((item) => {
              const list = seats.filter(
                (seat) => seat.section === item
              );

              if (!list.length) return null;

              return (
                <div
                  key={item}
                  className="glass-panel p-4 text-center"
                >
                  <p className="text-xs text-muted font-bold">
                    {item}
                  </p>

                  <p className="text-lg font-extrabold mt-2">
                    {formatCurrency(
                      Math.min(...list.map((seat) => seat.price))
                    )}
                  </p>
                </div>
              );
            })}

          </div>
        </div>

        {/* Booking Summary */}

        <aside className="glass-panel p-6 lg:sticky lg:top-28">

          <h2 className="text-xl font-extrabold">
            Your Selection
          </h2>

          <p className="text-xs text-muted mt-2">
            {selectedIds.length} of {MAX_SEATS} seats selected
          </p>

          <div className="border-y border-white/10
            py-5 my-5 min-h-32"
          >
            {selectedSeats.length === 0 ? (

              <div className="text-center py-5">

                <Armchair
                  size={35}
                  className="mx-auto text-muted mb-3"
                />

                <p className="text-sm text-muted">
                  Select seats from the map.
                </p>

              </div>

            ) : (

              <div className="space-y-3 max-h-64 overflow-auto">

                {selectedSeats.map((seat) => (
                  <motion.div
                    key={getId(seat)}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3 p-3
                      rounded-xl bg-background border border-white/10"
                  >
                    <div className="rounded-lg bg-primary/20
                      p-2 text-primary-light"
                    >
                      <Armchair size={18} />
                    </div>

                    <div className="flex-1">

                      <p className="font-bold text-sm">
                        {seat.seatNumber}
                      </p>

                      <p className="text-xs text-muted">
                        {seat.section}
                      </p>

                    </div>

                    <p className="text-sm font-bold">
                      {formatCurrency(seat.price)}
                    </p>

                    <button
                      disabled={reserving}
                      aria-label={`Remove ${seat.seatNumber}`}
                      onClick={() => toggleSeat(seat)}
                      className="text-muted hover:text-red-400"
                    >
                      <X size={16} />
                    </button>

                  </motion.div>
                ))}

              </div>

            )}
          </div>

          <div className="flex justify-between
            text-sm text-muted mb-4"
          >
            <span>Tickets</span>
            <span>{selectedSeats.length}</span>
          </div>

          <div className="flex justify-between items-center
            mb-6"
          >
            <span className="font-bold">
              Total
            </span>

            <span className="text-3xl font-extrabold">
              {formatCurrency(total)}
            </span>
          </div>

          <button
            disabled={
              !selectedIds.length ||
              reserving ||
              Boolean(error)
            }
            onClick={handleReserve}
            className="btn-primary w-full justify-center
              disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {reserving ? (
              <>
                <LoaderCircle
                  size={19}
                  className="animate-spin"
                />
                Reserving...
              </>
            ) : (
              <>
                Reserve & Continue
                <ArrowRight size={18} />
              </>
            )}
          </button>

          <div className="rounded-xl border border-warning/20
            bg-warning/5 p-4 mt-5"
          >
            <div className="flex items-center gap-2
              text-warning font-bold text-sm"
            >
              <Clock3 size={18} />
              5-minute seat hold
            </div>

            <p className="text-xs text-muted leading-5 mt-2">
              Your timer starts only after the server
              successfully reserves your seats.
            </p>
          </div>

          <div className="flex items-center gap-2
            text-xs text-muted mt-5"
          >
            <ShieldCheck
              size={17}
              className="text-success shrink-0"
            />
            Protected against double booking
          </div>

        </aside>
      </div>
    </div>
  );
}