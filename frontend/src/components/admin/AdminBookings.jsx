import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import {
  Search,
  RefreshCw,
  Ticket,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  MapPin,
  CreditCard,
  Users,
  AlertCircle,
  LoaderCircle,
  ClipboardList,
  X,
} from 'lucide-react';

import {
  adminAPI,
  getErrorMessage,
} from '../../services/api';

import {
  formatCurrency,
  formatDate,
  formatTime,
} from '../../utils/formatters';

const PAGE_SIZE = 10;

const statusOptions = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REFUNDED', label: 'Refunded' },
];

function StatusBadge({ status }) {
  const styles = {
    CONFIRMED:
      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',

    SUCCESS:
      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',

    VALID:
      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',

    CANCELLED:
      'bg-red-500/10 text-red-400 border-red-500/20',

    FAILED:
      'bg-red-500/10 text-red-400 border-red-500/20',

    REFUNDED:
      'bg-blue-500/10 text-blue-400 border-blue-500/20',

    USED:
      'bg-blue-500/10 text-blue-400 border-blue-500/20',

    PENDING:
      'bg-amber-500/10 text-amber-400 border-amber-500/20',
  };

  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        rounded-full border px-2.5 py-1
        text-[10px] font-semibold tracking-wide
        ${styles[status] ||
          'bg-white/5 text-gray-400 border-white/10'}
      `}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {status || 'UNKNOWN'}
    </span>
  );
}

function DetailItem({ label, children }) {
  return (
    <div>
      <p className="mb-1.5 text-xs text-gray-500">
        {label}
      </p>

      <div className="text-sm text-gray-200">
        {children}
      </div>
    </div>
  );
}

function BookingDetails({ booking }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      className="grid gap-4 p-5 md:grid-cols-3"
    >
      {/* Event details */}
      <div className="rounded-xl border border-white/5 bg-white/[0.025] p-4">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={17} className="text-violet-400" />

          <h4 className="text-sm font-semibold text-white">
            Event Details
          </h4>
        </div>

        <div className="space-y-3">
          <DetailItem label="Event">
            {booking.event?.title || 'Unavailable'}
          </DetailItem>

          <DetailItem label="Venue">
            <span className="flex items-center gap-1.5">
              <MapPin size={13} className="text-gray-500" />

              {[
                booking.event?.venue,
                booking.event?.city,
              ].filter(Boolean).join(', ') || 'Unavailable'}
            </span>
          </DetailItem>

          <DetailItem label="Event Date">
            {booking.event?.eventDate
              ? formatDate(booking.event.eventDate)
              : 'Unavailable'}
          </DetailItem>

          <DetailItem label="Booked Seats">
            <div className="flex flex-wrap gap-1.5">
              {(booking.seats || []).map((seat) => (
                <span
                  key={seat._id || seat.seatNumber}
                  className="rounded-md border border-violet-500/20
                    bg-violet-500/10 px-2 py-1 text-xs
                    text-violet-300"
                >
                  {seat.seatNumber}
                </span>
              ))}

              {!booking.seats?.length && 'Unavailable'}
            </div>
          </DetailItem>
        </div>
      </div>

      {/* Payment details */}
      <div className="rounded-xl border border-white/5 bg-white/[0.025] p-4">
        <div className="mb-4 flex items-center gap-2">
          <CreditCard size={17} className="text-violet-400" />

          <h4 className="text-sm font-semibold text-white">
            Payment Details
          </h4>
        </div>

        <div className="space-y-3">
          <DetailItem label="Payment Reference">
            <span className="break-all font-mono text-xs">
              {booking.payment?.paymentReference || 'Unavailable'}
            </span>
          </DetailItem>

          <DetailItem label="Payment Amount">
            <span className="font-semibold text-white">
              {formatCurrency(
                booking.payment?.amount ??
                booking.totalPrice ??
                0
              )}
            </span>
          </DetailItem>

          <DetailItem label="Payment Status">
            <StatusBadge status={booking.payment?.status} />
          </DetailItem>

          <DetailItem label="Payment Provider">
            {booking.payment?.provider || 'Unavailable'}
          </DetailItem>

          <DetailItem label="Paid At">
            {booking.payment?.paidAt
              ? `${formatDate(booking.payment.paidAt)}, ${formatTime(
                  booking.payment.paidAt
                )}`
              : 'Unavailable'}
          </DetailItem>
        </div>
      </div>

      {/* Ticket details */}
      <div className="rounded-xl border border-white/5 bg-white/[0.025] p-4">
        <div className="mb-4 flex items-center gap-2">
          <Ticket size={17} className="text-violet-400" />

          <h4 className="text-sm font-semibold text-white">
            Ticket Details
          </h4>
        </div>

        <div className="space-y-3">
          <DetailItem label="Ticket Reference">
            <span className="break-all font-mono text-xs">
              {booking.ticket?.ticketReference || 'Not generated'}
            </span>
          </DetailItem>

          <DetailItem label="Ticket Status">
            <StatusBadge
              status={
                booking.ticket?.status ||
                (booking.status === 'CONFIRMED'
                  ? 'PENDING'
                  : 'UNAVAILABLE')
              }
            />
          </DetailItem>

          <DetailItem label="Issued At">
            {booking.ticket?.issuedAt
              ? `${formatDate(booking.ticket.issuedAt)}, ${formatTime(
                  booking.ticket.issuedAt
                )}`
              : 'Not issued'}
          </DetailItem>

          <DetailItem label="Entry Verification">
            {booking.ticket?.usedAt
              ? `${formatDate(booking.ticket.usedAt)}, ${formatTime(
                  booking.ticket.usedAt
                )}`
              : 'Not recorded'}
          </DetailItem>
        </div>
      </div>
    </motion.div>
  );
}

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [expandedBooking, setExpandedBooking] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // Fetch paginated bookings
  useEffect(() => {
    let active = true;

    async function loadBookings() {
      setLoading(true);
      setError('');

      try {
        const response = await adminAPI.getBookings({
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          status: status === 'ALL' ? undefined : status,
        });

        if (!active) return;

        const result = response.data;

        setBookings(
          Array.isArray(result.data)
            ? result.data
            : []
        );

        setPagination(
          result.pagination || {
            page,
            limit: PAGE_SIZE,
            total: 0,
            totalPages: 0,
          }
        );

        setExpandedBooking(null);

        const lastPage = Math.max(
          1,
          result.pagination?.totalPages || 1
        );

        if (page > lastPage) {
          setPage(lastPage);
        }
      } catch (err) {
        if (!active) return;

        setError(getErrorMessage(err));
        setBookings([]);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBookings();

    return () => {
      active = false;
    };
  }, [page, status, debouncedSearch, refreshKey]);

  const refreshBookings = useCallback(() => {
    setRefreshKey((previous) => previous + 1);
  }, []);

  function handleStatusChange(event) {
    setStatus(event.target.value);
    setPage(1);
  }

  function clearFilters() {
    setSearch('');
    setDebouncedSearch('');
    setStatus('ALL');
    setPage(1);
  }

  function toggleBooking(id) {
    setExpandedBooking((previous) =>
      previous === id ? null : id
    );
  }

  const firstResult =
    pagination.total === 0
      ? 0
      : (page - 1) * PAGE_SIZE + 1;

  const lastResult = Math.min(
    page * PAGE_SIZE,
    pagination.total
  );

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      {/* Section header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <ClipboardList
              size={23}
              className="text-violet-400"
            />

            <h2 className="text-xl font-bold text-white">
              Bookings Management
            </h2>
          </div>

          <p className="text-sm text-gray-400">
            Monitor customer bookings, payments and issued tickets.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshBookings}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl
            border border-white/10 bg-white/5 px-4 py-2.5
            text-sm text-gray-300 transition
            hover:border-violet-500/40 hover:text-white
            disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={loading ? 'animate-spin' : ''}
          />

          Refresh
        </button>
      </div>

      {/* Results summary */}
      <div className="glass-panel flex flex-wrap items-center
        justify-between gap-4 p-5"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center
            justify-center rounded-xl bg-violet-500/10"
          >
            <Users size={23} className="text-violet-400" />
          </div>

          <div>
            <p className="text-xs font-medium text-gray-400">
              Matching Bookings
            </p>

            <p className="mt-1 text-2xl font-bold text-white">
              {loading || error ? '—' : pagination.total}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-violet-500/20
          bg-violet-500/5 px-3 py-2 text-xs text-violet-300"
        >
          Administrator Access
        </div>
      </div>

      {/* Search and filters */}
      <div className="glass-panel p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2
                -translate-y-1/2 text-gray-500"
            />

            <input
              type="text"
              aria-label="Search bookings"
              placeholder="Search reference, customer, email or event..."
              value={search}
              maxLength={100}
              onChange={(event) => setSearch(event.target.value)}
              className="w-full rounded-xl border border-white/10
                bg-white/[0.035] py-3 pl-11 pr-10
                text-sm text-white outline-none
                placeholder:text-gray-500
                focus:border-violet-500/60"
            />

            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2
                  -translate-y-1/2 text-gray-500
                  hover:text-white"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <select
            aria-label="Filter by booking status"
            value={status}
            onChange={handleStatusChange}
            className="min-w-[170px] rounded-xl border
              border-white/10 bg-[#20212b] px-4 py-3
              text-sm text-gray-200 outline-none
              focus:border-violet-500/60"
          >
            {statusOptions.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

          {(search || status !== 'ALL') && (
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl border border-white/10
                px-4 py-2 text-sm text-gray-400
                hover:bg-white/5 hover:text-white"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Bookings table */}
      <div className="glass-panel overflow-hidden">
        {loading ? (
          <div className="flex min-h-[320px] flex-col
            items-center justify-center gap-3"
          >
            <LoaderCircle
              size={30}
              className="animate-spin text-violet-400"
            />

            <p className="text-sm text-gray-400">
              Loading bookings...
            </p>
          </div>
        ) : error ? (
          <div className="flex min-h-[320px] flex-col
            items-center justify-center gap-3 p-6 text-center"
          >
            <AlertCircle size={32} className="text-red-400" />

            <h3 className="font-semibold text-white">
              Unable to load bookings
            </h3>

            <p className="text-sm text-gray-400">
              {error}
            </p>

            <button
              type="button"
              onClick={refreshBookings}
              className="mt-2 rounded-lg bg-violet-600
                px-4 py-2 text-sm font-medium text-white
                hover:bg-violet-500"
            >
              Try Again
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex min-h-[320px] flex-col
            items-center justify-center gap-3 p-6 text-center"
          >
            <div className="rounded-2xl bg-violet-500/10 p-5">
              <Ticket size={32} className="text-violet-400" />
            </div>

            <h3 className="font-semibold text-white">
              No bookings found
            </h3>

            <p className="text-sm text-gray-400">
              {search || status !== 'ALL'
                ? 'Try changing your search or filters.'
                : 'Customer bookings will appear here.'}
            </p>

            {(search || status !== 'ALL') && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-medium text-violet-400
                  hover:text-violet-300"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead>
                <tr className="border-b border-white/5
                  bg-white/[0.025]"
                >
                  {[
                    'Booking Reference',
                    'Customer',
                    'Event',
                    'Seats',
                    'Amount',
                    'Booking Status',
                    'Payment',
                    'Ticket',
                    '',
                  ].map((heading, index) => (
                    <th
                      key={index}
                      className="whitespace-nowrap px-4 py-4
                        text-[11px] font-semibold uppercase
                        tracking-wider text-gray-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              {bookings.map((booking) => (
                <tbody key={booking._id}>
                  <tr className="border-b border-white/5
                    transition-colors hover:bg-white/[0.025]"
                  >
                    <td className="px-4 py-4">
                      <p className="max-w-[170px] break-all
                        font-mono text-xs font-semibold
                        text-violet-300"
                      >
                        {booking.bookingReference}
                      </p>

                      <p className="mt-1.5 text-[11px] text-gray-500">
                        {booking.bookedAt
                          ? formatDate(booking.bookedAt)
                          : '—'}
                      </p>

                      <p className="mt-0.5 text-[10px] text-gray-600">
                        {booking.bookedAt
                          ? formatTime(booking.bookedAt)
                          : ''}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="text-sm font-medium text-white">
                        {booking.customer?.name || 'Unknown Customer'}
                      </p>

                      <p className="mt-1 max-w-[190px]
                        break-all text-xs text-gray-500"
                      >
                        {booking.customer?.email || 'Unavailable'}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <p className="max-w-[190px]
                        text-sm font-medium text-gray-200"
                      >
                        {booking.event?.title || 'Unavailable'}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {booking.event?.city || '—'}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span className="rounded-lg border
                        border-white/5 bg-white/5 px-2.5 py-1.5
                        text-xs font-medium text-gray-300"
                      >
                        {booking.seats?.length || 0} seats
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="text-sm font-semibold text-white">
                        {formatCurrency(booking.totalPrice || 0)}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={booking.status} />
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={booking.payment?.status} />
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge
                        status={
                          booking.ticket?.status ||
                          (booking.status === 'CONFIRMED'
                            ? 'PENDING'
                            : 'UNAVAILABLE')
                        }
                      />
                    </td>

                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => toggleBooking(booking._id)}
                        aria-expanded={
                          expandedBooking === booking._id
                        }
                        aria-label={
                          expandedBooking === booking._id
                            ? 'Hide booking details'
                            : 'View booking details'
                        }
                        className="rounded-lg border border-white/10
                          bg-white/5 p-2 text-gray-400 transition
                          hover:border-violet-500/30
                          hover:text-violet-300"
                      >
                        <ChevronDown
                          size={16}
                          className={`transition-transform ${
                            expandedBooking === booking._id
                              ? 'rotate-180'
                              : ''
                          }`}
                        />
                      </button>
                    </td>
                  </tr>

                  <AnimatePresence>
                    {expandedBooking === booking._id && (
                      <tr className="border-b border-white/5
                        bg-black/10"
                      >
                        <td colSpan={9}>
                          <BookingDetails booking={booking} />
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </tbody>
              ))}
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && pagination.total > 0 && (
          <div className="flex flex-wrap items-center
            justify-between gap-4 border-t border-white/5 p-4"
          >
            <p className="text-xs text-gray-500">
              Showing {firstResult}–{lastResult} of{' '}
              {pagination.total} bookings
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) => Math.max(1, previous - 1))
                }
                className="rounded-lg border border-white/10
                  bg-white/5 p-2 text-gray-300
                  hover:bg-white/10
                  disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft size={17} />
              </button>

              <span className="px-3 text-xs text-gray-400">
                Page{' '}
                <span className="font-semibold text-white">
                  {page}
                </span>{' '}
                of {Math.max(1, pagination.totalPages)}
              </span>

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((previous) => previous + 1)
                }
                className="rounded-lg border border-white/10
                  bg-white/5 p-2 text-gray-300
                  hover:bg-white/10
                  disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-600">
        Booking information is read-only. Payment transactions
        are simulated within the SeatLock platform.
      </p>
    </motion.section>
  );
}