import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  LayoutDashboard,
  CalendarDays,
  Armchair,
  Ticket,
  Plus,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  ArrowUpRight,
  Activity,
  X,
} from 'lucide-react';

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';

import AdminBookings from '../../components/admin/AdminBookings';
import TicketVerification from '../../components/admin/TicketVerification';

import {
  eventAPI,
  getErrorMessage,
} from '../../services/api';

import {
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

const categories = [
  'Music',
  'Sports',
  'Comedy',
  'Theatre',
  'Festivals',
];

const initialForm = {
  title: '',
  description: '',
  category: 'Music',
  venue: '',
  city: '',
  eventDate: '',
  imageUrl: '',
  bannerUrl: '',
  price: '',
  totalSeats: 100,
  isFeatured: false,
};

const chartColors = {
  Available: '#24c99a',
  Held: '#f5b75b',
  Booked: '#7958ed',
};

export default function AdminDashboard() {
  const [events, setEvents] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [reload, setReload] = useState(0);

  const [tab, setTab] = useState('overview');
  const [form, setForm] = useState(initialForm);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      setWarning('');

      try {
        const response = await eventAPI.getAll({
          limit: 50,
          page: 1,
        });

        const data = response.data.data;

        const list = Array.isArray(data)
          ? data
          : data?.events;

        if (!Array.isArray(list)) {
          throw new Error('Invalid event response');
        }

        if (!active) return;

        setEvents(list);

        const results = await Promise.allSettled(
          list.map(async (event) => {
            const id = event._id || event.id;

            const response = await eventAPI.getSeats(id);

            const data = response.data.data;

            const seats = Array.isArray(data)
              ? data
              : data?.seats;

            if (!Array.isArray(seats)) {
              throw new Error('Invalid inventory response');
            }

            const available = seats.filter(
              (seat) => seat.status === 'AVAILABLE'
            ).length;

            const held = seats.filter(
              (seat) => seat.status === 'HELD'
            ).length;

            const booked = seats.filter(
              (seat) => seat.status === 'BOOKED'
            ).length;

            return {
              id,
              name: event.title,
              available,
              held,
              booked,
              total: seats.length,
            };
          })
        );

        if (!active) return;

        const valid = results
          .filter((result) => result.status === 'fulfilled')
          .map((result) => result.value);

        setInventory(valid);

        if (valid.length !== list.length) {
          setWarning(
            'Some event inventories could not be loaded. Analytics are partial.'
          );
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

    loadDashboard();

    return () => {
      active = false;
    };
  }, [reload]);

  const totals = inventory.reduce(
    (result, event) => ({
      available: result.available + event.available,
      held: result.held + event.held,
      booked: result.booked + event.booked,
      total: result.total + event.total,
    }),
    {
      available: 0,
      held: 0,
      booked: 0,
      total: 0,
    }
  );

  const occupancy = totals.total
    ? Math.round((totals.booked / totals.total) * 100)
    : 0;

  const pieData = [
    { name: 'Available', value: totals.available },
    { name: 'Held', value: totals.held },
    { name: 'Booked', value: totals.booked },
  ].filter((item) => item.value > 0);

  function updateField(e) {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  async function handleCreate(e) {
    e.preventDefault();

    if (creating) return;

    setFormError('');
    setSuccess('');

    const price = Number(form.price);
    const totalSeats = Number(form.totalSeats);
    const eventDate = new Date(form.eventDate);

    if (form.title.trim().length < 3) {
      setFormError(
        'Event title must contain at least 3 characters.'
      );
      return;
    }

    if (form.description.trim().length < 10) {
      setFormError(
        'Please enter a detailed event description.'
      );
      return;
    }

    if (
      Number.isNaN(eventDate.getTime()) ||
      eventDate.getTime() <= Date.now()
    ) {
      setFormError('Event date must be in the future.');
      return;
    }

    if (
      !Number.isInteger(price) ||
      price < 1 ||
      price > 1000000
    ) {
      setFormError('Enter a valid ticket price.');
      return;
    }

    if (
      !Number.isInteger(totalSeats) ||
      totalSeats < 10 ||
      totalSeats > 1000
    ) {
      setFormError(
        'Total seats must be between 10 and 1000.'
      );
      return;
    }

    setCreating(true);

    try {
      await eventAPI.create({
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        venue: form.venue.trim(),
        city: form.city.trim(),
        eventDate: eventDate.toISOString(),
        imageUrl: form.imageUrl.trim(),
        bannerUrl: form.bannerUrl.trim(),
        price,
        totalSeats,
        isFeatured: form.isFeatured,
      });

      setSuccess(
        'Event created successfully. Seat inventory generated automatically.'
      );

      setForm({ ...initialForm });
      setTab('events');
      setReload((value) => value + 1);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  const stats = [
    {
      label: 'Upcoming Events Loaded',
      value: events.length,
      icon: CalendarDays,
      color: 'text-primary-light',
    },
    {
      label: 'Total Seats',
      value: totals.total,
      icon: Armchair,
      color: 'text-blue-400',
    },
    {
      label: 'Booked Seats',
      value: totals.booked,
      icon: Ticket,
      color: 'text-success',
    },
    {
      label: 'Seat Occupancy',
      value: `${occupancy}%`,
      icon: Activity,
      color: 'text-warning',
    },
  ];

  const fields = [
    {
      name: 'title',
      label: 'Event title',
      placeholder: 'After Hours Festival',
      type: 'text',
    },
    {
      name: 'venue',
      label: 'Venue',
      placeholder: 'Phoenix Arena',
      type: 'text',
    },
    {
      name: 'city',
      label: 'City',
      placeholder: 'Pune',
      type: 'text',
    },
    {
      name: 'eventDate',
      label: 'Event date and time',
      type: 'datetime-local',
    },
    {
      name: 'price',
      label: 'Base ticket price (INR)',
      placeholder: '1000',
      type: 'number',
      min: 1,
      max: 1000000,
    },
    {
      name: 'totalSeats',
      label: 'Total seats',
      placeholder: '100',
      type: 'number',
      min: 10,
      max: 1000,
    },
    {
      name: 'imageUrl',
      label: 'Event image URL',
      placeholder: 'https://...',
      type: 'url',
    },
    {
      name: 'bannerUrl',
      label: 'Banner image URL (optional)',
      placeholder: 'https://...',
      type: 'url',
    },
  ];

  return (
    <div className="page-container py-10 md:py-14">

      {/* Dashboard Header */}

      <div
        className="flex flex-wrap justify-between
          items-end gap-5 mb-9"
      >
        <div>
          <p
            className="flex items-center gap-2 text-xs
              font-bold tracking-[0.2em] text-primary-light mb-3"
          >
            <LayoutDashboard size={17} />
            SEATLOCK CONTROL CENTER
          </p>

          <h1 className="text-4xl md:text-5xl font-extrabold">
            Admin Dashboard
          </h1>

          <p className="text-muted mt-4">
            Manage events, monitor seat inventory and track
            customer bookings and verify tickets.
          </p>
        </div>

        <div className="flex gap-3">

          {tab !== 'bookings' && tab !== 'verification' && (
            <button
              type="button"
              onClick={() => setReload((value) => value + 1)}
              className="btn-secondary"
            >
              <RefreshCw
                size={18}
                className={loading ? 'animate-spin' : ''}
              />

              Refresh
            </button>
          )}

          <button
            type="button"
            onClick={() => setTab('create')}
            className="btn-primary"
          >
            <Plus size={19} />
            Create Event
          </button>

        </div>
      </div>

      {/* Dashboard Navigation */}

      <div className="flex flex-wrap gap-3 mb-8">

        {[
          ['overview', 'Overview'],
          ['events', 'Manage Events'],
          ['create', 'Create Event'],
          ['bookings', 'Bookings'],
          ['verification', 'Verify Tickets'],
        ].map(([value, label]) => (
          <button
            type="button"
            key={value}
            onClick={() => setTab(value)}
            className={`px-5 py-3 rounded-xl
              text-sm font-bold border transition-all ${
                tab === value
                  ? 'bg-primary border-primary'
                  : 'bg-surface border-white/10 text-muted'
              }`}
          >
            {label}
          </button>
        ))}

      </div>

      {/* Success Message */}

      {success && (
        <div
          className="flex items-center gap-3
            rounded-xl border border-success/30
            bg-success/10 text-success p-4 mb-6"
        >
          <CheckCircle2 size={20} />

          <p className="flex-1 text-sm">
            {success}
          </p>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss success message"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Inventory Errors */}

      {error &&
        tab !== 'create' &&
        tab !== 'bookings' && tab !== 'verification' && (
          <div
            className="flex gap-3 p-4 rounded-xl
              bg-red-500/10 border border-red-500/30
              text-red-400 mb-6"
          >
            <AlertCircle size={20} />

            {error}
          </div>
        )}

      {warning &&
        tab !== 'create' &&
        tab !== 'bookings' && tab !== 'verification' && (
          <p className="text-warning text-sm mb-6">
            {warning}
          </p>
        )}

      {/* Overview */}

      {tab === 'overview' && (
        <>

          {/* Statistics Cards */}

          <div
            className="grid grid-cols-2 xl:grid-cols-4
              gap-4 md:gap-5 mb-8"
          >
            {stats.map((item, index) => {
              const Icon = item.icon;

              return (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  className="glass-panel p-5 md:p-6"
                >
                  <div
                    className="w-12 h-12 rounded-xl
                      bg-primary/10 flex items-center
                      justify-center"
                  >
                    <Icon
                      size={24}
                      className={item.color}
                    />
                  </div>

                  <p
                    className="text-xs md:text-sm
                      text-muted mt-5"
                  >
                    {item.label}
                  </p>

                  <p
                    className="text-3xl md:text-4xl
                      font-extrabold mt-2"
                  >
                    {loading || error ? 'â€”' : item.value}
                  </p>

                </motion.div>
              );
            })}
          </div>

          {/* Charts */}

          <div className="grid lg:grid-cols-2 gap-6">

            {/* Seat Distribution */}

            <section className="glass-panel p-6 min-w-0">

              <h2 className="text-xl font-extrabold">
                Seat Distribution
              </h2>

              <p className="text-xs text-muted mt-2">
                Current inventory across loaded events
              </p>

              {loading ? (
                <div className="skeleton h-72 mt-6" />
              ) : error || !pieData.length ? (
                <div
                  className="h-72 flex items-center
                    justify-center text-muted"
                >
                  No inventory data available.
                </div>
              ) : (
                <>
                  <div className="h-72 mt-4">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <PieChart>

                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={65}
                          outerRadius={105}
                          paddingAngle={4}
                          stroke="none"
                        >
                          {pieData.map((item) => (
                            <Cell
                              key={item.name}
                              fill={chartColors[item.name]}
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            background: '#20212b',
                            border: '1px solid #40414d',
                            borderRadius: 12,
                            color: '#ffffff',
                          }}
                        />

                      </PieChart>
                    </ResponsiveContainer>

                  </div>

                  <div
                    className="flex flex-wrap
                      justify-center gap-5"
                  >
                    {pieData.map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center gap-2
                          text-xs text-muted"
                      >
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{
                            background: chartColors[item.name],
                          }}
                        />

                        {item.name}: {item.value}
                      </div>
                    ))}
                  </div>
                </>
              )}

            </section>

            {/* Event-wise Inventory */}

            <section className="glass-panel p-6 min-w-0">

              <h2 className="text-xl font-extrabold">
                Event-wise Inventory
              </h2>

              <p className="text-xs text-muted mt-2">
                Available, held and booked seats
              </p>

              {loading ? (
                <div className="skeleton h-72 mt-6" />
              ) : error || !inventory.length ? (
                <div
                  className="h-72 flex items-center
                    justify-center text-muted"
                >
                  No event data available.
                </div>
              ) : (
                <div className="h-80 mt-5">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <BarChart data={inventory.slice(0, 10)}>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#ffffff10"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#9899aa"
                        fontSize={10}
                        tickFormatter={(value) =>
                          value.length > 16
                            ? `${value.slice(0, 16)}...`
                            : value
                        }
                      />

                      <YAxis
                        stroke="#9899aa"
                        fontSize={11}
                        allowDecimals={false}
                      />

                      <Tooltip
                        contentStyle={{
                          background: '#20212b',
                          border: '1px solid #40414d',
                          borderRadius: 12,
                        }}
                      />

                      <Legend />

                      <Bar
                        dataKey="available"
                        name="Available"
                        stackId="seats"
                        fill="#24c99a"
                      />

                      <Bar
                        dataKey="held"
                        name="Held"
                        stackId="seats"
                        fill="#f5b75b"
                      />

                      <Bar
                        dataKey="booked"
                        name="Booked"
                        stackId="seats"
                        fill="#7958ed"
                        radius={[5, 5, 0, 0]}
                      />

                    </BarChart>
                  </ResponsiveContainer>

                </div>
              )}

            </section>

          </div>

          <p className="text-xs text-muted mt-5">
            Analytics represent up to 50 loaded upcoming events.
            Inventory is refreshed manually using the Refresh button.
          </p>

        </>
      )}

      {/* Manage Events */}

      {tab === 'events' && (
        <section className="glass-panel overflow-hidden">

          <div
            className="flex flex-wrap justify-between
              items-center gap-3 p-6 border-b border-white/10"
          >
            <h2 className="text-xl font-extrabold">
              Upcoming Events
            </h2>

            <span className="text-sm text-muted">
              {events.length} events loaded
            </span>
          </div>

          {loading ? (
            <div className="p-6">
              <div className="skeleton h-48" />
            </div>
          ) : error ? (
            <p className="p-10 text-center text-red-400">
              Event data unavailable.
            </p>
          ) : !events.length ? (
            <p className="p-10 text-center text-muted">
              No upcoming events found.
            </p>
          ) : (
            <div className="overflow-x-auto">

              <table
                className="w-full text-left
                  text-sm min-w-[800px]"
              >
                <thead
                  className="bg-background/50
                    text-muted text-xs"
                >
                  <tr>
                    {[
                      'Event',
                      'Date',
                      'Category',
                      'Base Price',
                      'Available',
                      'Held',
                      'Booked',
                      'Action',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="p-4 font-semibold"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>

                  {events.map((event) => {
                    const id = event._id || event.id;

                    const seats = inventory.find(
                      (item) =>
                        String(item.id) === String(id)
                    );

                    return (
                      <tr
                        key={id}
                        className="border-t border-white/10
                          hover:bg-white/5"
                      >
                        <td className="p-4">

                          <div className="flex items-center gap-3">

                            {event.imageUrl && (
                              <img
                                src={event.imageUrl}
                                alt=""
                                className="w-12 h-12 rounded-lg
                                  object-cover"
                              />
                            )}

                            <div>
                              <p className="font-bold">
                                {event.title}
                              </p>

                              <p className="text-xs text-muted mt-1">
                                {event.city}
                              </p>
                            </div>

                          </div>

                        </td>

                        <td className="p-4">
                          {formatDate(event.eventDate)}
                        </td>

                        <td className="p-4">
                          {event.category}
                        </td>

                        <td className="p-4">
                          {formatCurrency(event.price)}
                        </td>

                        <td className="p-4 text-success font-bold">
                          {seats?.available ?? 'â€”'}
                        </td>

                        <td className="p-4 text-warning font-bold">
                          {seats?.held ?? 'â€”'}
                        </td>

                        <td className="p-4 text-primary-light font-bold">
                          {seats?.booked ?? 'â€”'}
                        </td>

                        <td className="p-4">

                          <Link
                            to={`/events/${id}`}
                            className="inline-flex items-center
                              gap-2 text-primary-light font-bold"
                          >
                            View

                            <ArrowUpRight size={16} />
                          </Link>

                        </td>

                      </tr>
                    );
                  })}

                </tbody>
              </table>

            </div>
          )}

        </section>
      )}

      {/* Bookings Management */}

      {tab === 'bookings' && (
        <AdminBookings />
      )}

      {/* Ticket Verification */}

      {tab === 'verification' && (
        <TicketVerification />
      )}

      {/* Create Event Form */}

      {tab === 'create' && (
        <motion.section
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-6 md:p-8 max-w-5xl"
        >

          <h2 className="text-2xl font-extrabold">
            Create a New Event
          </h2>

          <p className="text-muted text-sm mt-3 mb-7">
            Event creation automatically generates seat inventory
            through the backend transaction.
          </p>

          {formError && (
            <div
              role="alert"
              className="flex gap-3 p-4 mb-6
                rounded-xl bg-red-500/10 border border-red-500/30
                text-red-400 text-sm"
            >
              <AlertCircle
                size={20}
                className="shrink-0"
              />

              {formError}
            </div>
          )}

          <form onSubmit={handleCreate}>

            <div className="grid md:grid-cols-2 gap-5">

              {fields.map((field) => (
                <div key={field.name}>

                  <label
                    htmlFor={field.name}
                    className="text-sm font-semibold"
                  >
                    {field.label}
                  </label>

                  <input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    value={form[field.name]}
                    onChange={updateField}
                    placeholder={field.placeholder}
                    min={field.min}
                    max={field.max}
                    required={field.name !== 'bannerUrl'}
                    className="input-field w-full mt-2"
                  />

                </div>
              ))}

              <div>

                <label
                  htmlFor="category"
                  className="text-sm font-semibold"
                >
                  Category
                </label>

                <select
                  id="category"
                  name="category"
                  value={form.category}
                  onChange={updateField}
                  className="input-field w-full mt-2"
                >
                  {categories.map((category) => (
                    <option
                      key={category}
                      value={category}
                    >
                      {category}
                    </option>
                  ))}
                </select>

              </div>

              <label
                className="flex items-center gap-3
                  text-sm text-muted self-end pb-4"
              >
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={form.isFeatured}
                  onChange={updateField}
                  className="accent-primary w-5 h-5"
                />

                Feature this event on the homepage
              </label>

            </div>

            {/* Event Description */}

            <div className="mt-5">

              <label
                htmlFor="description"
                className="text-sm font-semibold"
              >
                Event description
              </label>

              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={updateField}
                required
                minLength={10}
                maxLength={5000}
                rows={5}
                placeholder="Describe the event experience..."
                className="input-field w-full mt-2 resize-y"
              />

            </div>

            {/* Pricing Preview */}

            <div
              className="rounded-2xl border border-primary/20
                bg-primary/5 p-5 mt-6"
            >
              <h3 className="font-bold mb-4">
                Automatic Seat Pricing
              </h3>

              <div className="grid grid-cols-3 gap-3">

                {[
                  ['STANDARD', 1],
                  ['PREMIUM', 1.5],
                  ['VIP', 2],
                ].map(([name, multiplier]) => (
                  <div
                    key={name}
                    className="bg-background rounded-xl
                      p-4 text-center"
                  >
                    <p className="text-xs text-muted">
                      {name}
                    </p>

                    <p className="font-extrabold text-lg mt-2">
                      {formatCurrency(
                        Math.round(
                          (Number(form.price) || 0) * multiplier
                        )
                      )}
                    </p>
                  </div>
                ))}

              </div>

              <p className="text-xs text-muted mt-4">
                Final seat allocation and pricing are determined
                by the backend.
              </p>

            </div>

            {/* Form Actions */}

            <div className="flex flex-wrap gap-4 mt-7">

              <button
                type="submit"
                disabled={creating}
                className="btn-primary disabled:opacity-50"
              >
                {creating ? (
                  <>
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />

                    Creating Event...
                  </>
                ) : (
                  <>
                    <Plus size={19} />

                    Publish Event
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={creating}
                onClick={() => {
                  setForm({ ...initialForm });
                  setFormError('');
                }}
                className="btn-secondary"
              >
                Reset Form
              </button>

            </div>

          </form>

        </motion.section>
      )}

    </div>
  );
}
