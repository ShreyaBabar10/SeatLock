import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  RefreshCw,
  CalendarX,
} from 'lucide-react';

import EventCard from './EventCard';

import {
  eventAPI,
  getErrorMessage,
} from '../../services/api';

export default function TrendingEvents() {
  const carouselRef = useRef(null);

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError('');

      try {
        const response = await eventAPI.getAll({
          page: 1,
          limit: 12,
        });

        const data = response.data.data;

        const list = Array.isArray(data)
          ? data
          : data?.events;

        if (!Array.isArray(list)) {
          throw new Error('Invalid event response');
        }

        const sorted = [...list].sort(
          (a, b) =>
            Number(Boolean(b.isFeatured)) -
            Number(Boolean(a.isFeatured))
        );

        if (active) {
          setEvents(sorted);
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

    loadEvents();

    return () => {
      active = false;
    };
  }, [reload]);

  useEffect(() => {
    const element = carouselRef.current;

    if (!element) return;

    function updateArrows() {
      setCanScrollLeft(element.scrollLeft > 5);

      setCanScrollRight(
        element.scrollLeft + element.clientWidth <
        element.scrollWidth - 5
      );
    }

    updateArrows();

    element.addEventListener('scroll', updateArrows);

    const observer = new ResizeObserver(updateArrows);
    observer.observe(element);

    return () => {
      element.removeEventListener('scroll', updateArrows);
      observer.disconnect();
    };

  }, [events, loading, error]);

  function scrollCarousel(direction) {
    const element = carouselRef.current;

    if (!element) return;

    const firstCard = element.firstElementChild;

    const distance = firstCard
      ? firstCard.getBoundingClientRect().width + 18
      : element.clientWidth;

    element.scrollBy({
      left: direction * distance,
      behavior: 'smooth',
    });
  }

  return (
    <section
      id="trending-events"
      className="page-container pt-6 pb-7 scroll-mt-24"
    >

      {/* Section Heading */}

      <div className="flex flex-wrap items-end
        justify-between gap-4 mb-5"
      >

        <div>

          <p className="flex items-center gap-2
            text-primary-light text-[10px]
            tracking-[0.18em] font-bold mb-2"
          >
            <TrendingUp size={15} />
            DISCOVER WHAT'S NEXT
          </p>

          <h2 className="text-2xl md:text-3xl font-extrabold">
            Trending Events
          </h2>

          <p className="text-sm text-muted mt-2">
            Discover featured and upcoming experiences.
          </p>

        </div>

        <div className="flex items-center gap-3">

          <button
            type="button"
            aria-label="Previous events"
            disabled={!canScrollLeft}
            onClick={() => scrollCarousel(-1)}
            className="w-9 h-9 rounded-lg
              border border-white/10 bg-surface
              flex items-center justify-center
              hover:border-primary hover:bg-primary/15
              transition disabled:opacity-30"
          >
            <ChevronLeft size={19} />
          </button>

          <button
            type="button"
            aria-label="Next events"
            disabled={!canScrollRight}
            onClick={() => scrollCarousel(1)}
            className="w-9 h-9 rounded-lg
              border border-white/10 bg-surface
              flex items-center justify-center
              hover:border-primary hover:bg-primary/15
              transition disabled:opacity-30"
          >
            <ChevronRight size={19} />
          </button>

          <Link
            to="/events"
            className="flex items-center gap-2
              text-xs font-bold text-primary-light ml-1"
          >
            View All
            <ArrowRight size={15} />
          </Link>

        </div>

      </div>

      {/* Loading */}

      {loading ? (

        <div className="grid grid-cols-2
          lg:grid-cols-4 gap-4"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="glass-panel overflow-hidden"
            >
              <div className="skeleton h-44" />

              <div className="p-4 space-y-3">
                <div className="skeleton h-5 w-3/4" />
                <div className="skeleton h-4 w-1/2" />
                <div className="skeleton h-9 w-full" />
              </div>
            </div>
          ))}
        </div>

      ) : error ? (

        <div className="glass-panel p-8 text-center">

          <p className="text-sm text-red-400">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setReload((value) => value + 1)}
            className="btn-secondary mt-4"
          >
            <RefreshCw size={15} />
            Try Again
          </button>

        </div>

      ) : events.length === 0 ? (

        <div className="glass-panel p-8 text-center">

          <CalendarX
            size={30}
            className="mx-auto text-primary-light mb-3"
          />

          <p className="text-sm font-semibold">
            No upcoming events
          </p>

          <p className="text-xs text-muted mt-2">
            New experiences will appear here.
          </p>

        </div>

      ) : (

        <div
          ref={carouselRef}
          className="event-carousel"
          aria-label="Upcoming events carousel"
        >

          {events.map((event, index) => (
            <EventCard
              key={event._id || event.id}
              event={event}
              index={index}
            />
          ))}

        </div>

      )}

    </section>
  );
}