import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Search,
  ArrowUpRight,
  LoaderCircle,
  Ticket,
} from 'lucide-react';

import { eventAPI } from '../../services/api';

export default function SearchSuggestions({
  query,
  onSelect,
}) {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    setEvents([]);
    setError(false);

    if (!query.trim()) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const response = await eventAPI.getAll({
          search: query.trim(),
          limit: 6,
        });

        const data = response.data.data;

        const list = Array.isArray(data)
          ? data
          : data?.events || [];

        if (active) {
          setEvents(list);
        }

      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }

    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };

  }, [query]);

  if (!query.trim()) return null;

  return (
    <div className="border-t border-white/10">

      <div className="p-3 max-h-80 overflow-y-auto">

        <p className="text-[10px] font-bold
          tracking-widest text-muted px-2 mb-2"
        >
          SUGGESTED EVENTS
        </p>

        {loading ? (

          <div className="flex items-center
            justify-center gap-2 py-5
            text-xs text-muted"
          >
            <LoaderCircle
              size={16}
              className="animate-spin text-primary-light"
            />
            Finding events...
          </div>

        ) : error ? (

          <p className="text-xs text-muted p-3">
            Unable to load event suggestions.
          </p>

        ) : events.length === 0 ? (

          <p className="text-xs text-muted p-3">
            No matching events found.
          </p>

        ) : (

          events.map((event) => (
            <button
              key={event._id || event.id}
              type="button"
              onClick={() =>
                navigate(`/events/${event._id || event.id}`)
              }
              className="flex items-center gap-3
                w-full p-2.5 rounded-xl text-left
                hover:bg-primary/10 transition-colors"
            >

              <div className="w-12 h-12 rounded-lg
                overflow-hidden bg-primary/10 shrink-0
                flex items-center justify-center"
              >

                {event.imageUrl ? (
                  <img
                    src={event.imageUrl}
                    alt={event.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Ticket
                    size={20}
                    className="text-primary-light"
                  />
                )}

              </div>

              <div className="flex-1 min-w-0">

                <p className="text-sm font-semibold truncate">
                  {event.title}
                </p>

                <p className="text-xs text-muted mt-1 truncate">
                  {event.category} · {event.city}
                </p>

              </div>

              <ArrowUpRight
                size={16}
                className="text-muted shrink-0"
              />

            </button>
          ))

        )}

      </div>

      <button
        type="button"
        onClick={() => onSelect(query.trim())}
        className="flex items-center gap-3 w-full
          px-5 py-4 border-t border-white/10
          rounded-b-2xl text-sm text-primary-light
          hover:bg-primary/10 transition"
      >

        <Search size={17} />

        <span className="flex-1 text-left">
          View all results for "{query}"
        </span>

        <ArrowUpRight size={16} />

      </button>

    </div>
  );
}