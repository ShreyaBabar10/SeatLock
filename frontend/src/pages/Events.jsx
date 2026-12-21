import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import SearchSuggestions from '../components/events/SearchSuggestions';

import {
  Search,
  SlidersHorizontal,
  MapPin,
  CalendarX,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Music2,
  Trophy,
  Laugh,
  Drama,
  PartyPopper,
  LayoutGrid,
} from 'lucide-react';

import EventCard from '../components/events/EventCard';

import {
  eventAPI,
  getErrorMessage,
} from '../services/api';

const categories = [
  { name: 'All', icon: LayoutGrid },
  { name: 'Music', icon: Music2 },
  { name: 'Sports', icon: Trophy },
  { name: 'Comedy', icon: Laugh },
  { name: 'Theatre', icon: Drama },
  { name: 'Festivals', icon: PartyPopper },
];

const PAGE_SIZE = 12;

export default function Events() {
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get('category') || 'All';

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [city, setCity] = useState('');
  const [debouncedCity, setDebouncedCity] = useState('');

  const [sort, setSort] = useState('upcoming');
  const [featured, setFeatured] = useState(false);
  const [page, setPage] = useState(1);

  const [events, setEvents] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  // Autocomplete states

  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [availableCities, setAvailableCities] = useState([]);

  const searchRef = useRef(null);
  const cityRef = useRef(null);

  // Load available cities from database

  useEffect(() => {
    let active = true;

    async function loadCities() {
      try {
        const citySet = new Set();

        let currentPage = 1;
        let hasMore = true;

        while (hasMore && active) {
          const response = await eventAPI.getAll({
            page: currentPage,
            limit: 50,
          });

          const body = response.data;
          const data = body.data;

          const list = Array.isArray(data)
            ? data
            : data?.events || [];

          list.forEach((event) => {
            if (event.city?.trim()) {
              citySet.add(event.city.trim());
            }
          });

          const pagination =
            body.pagination || data?.pagination || {};

          const pages =
            pagination.totalPages ??
            pagination.pages ??
            data?.totalPages ??
            body.totalPages;

          hasMore = pages !== undefined
            ? currentPage < pages
            : list.length === 50;

          currentPage += 1;
        }

        if (active) {
          setAvailableCities(
            [...citySet].sort((a, b) => a.localeCompare(b))
          );
        }

      } catch (err) {
        console.error('Unable to load cities:', err);
      }
    }

    loadCities();

    return () => {
      active = false;
    };
  }, [reload]);

  // Close dropdowns on outside click

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        searchRef.current &&
        !searchRef.current.contains(event.target)
      ) {
        setShowSuggestions(false);
      }

      if (
        cityRef.current &&
        !cityRef.current.contains(event.target)
      ) {
        setShowCitySuggestions(false);
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick);

    return () => {
      document.removeEventListener(
        'pointerdown',
        handleOutsideClick
      );
    };
  }, []);

  // Debounce search and city filters

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setDebouncedCity(city.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timeout);
  }, [search, city]);

  // Fetch events

  useEffect(() => {
    let active = true;

    async function loadEvents() {
      setLoading(true);
      setError('');

      try {
        const params = {
          page,
          limit: PAGE_SIZE,
        };

        if (debouncedSearch) {
          params.search = debouncedSearch;
        }

        if (category !== 'All') {
          params.category = category;
        }

        if (debouncedCity) {
          params.city = debouncedCity;
        }

        if (featured) {
          params.featured = true;
        }

        const response = await eventAPI.getAll(params);

        const body = response.data;
        const data = body.data;

        const list = Array.isArray(data)
          ? data
          : data?.events;

        if (!Array.isArray(list)) {
          throw new Error('Invalid event response');
        }

        const pagination =
          body.pagination || data?.pagination || {};

        if (active) {
          setEvents(list);

          setTotalPages(
            pagination.totalPages ??
            pagination.pages ??
            data?.totalPages ??
            body.totalPages ??
            (
              list.length === PAGE_SIZE
                ? page + 1
                : page
            )
          );

          setTotal(
            pagination.total ??
            pagination.totalEvents ??
            data?.total ??
            body.total ??
            null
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

    loadEvents();

    return () => {
      active = false;
    };

  }, [
    category,
    debouncedSearch,
    debouncedCity,
    featured,
    page,
    reload,
  ]);

  function selectCategory(value) {
    setPage(1);
    setShowSuggestions(false);
    setShowCitySuggestions(false);

    if (value === 'All') {
      setSearchParams({});
    } else {
      setSearchParams({ category: value });
    }
  }

  function selectCity(value) {
    setCity(value);
    setDebouncedCity(value);
    setSearch('');
    setDebouncedSearch('');
    setShowSuggestions(false);
    setShowCitySuggestions(false);
    setPage(1);
  }

  function selectSearchSuggestion(value) {
    const matchedCity = availableCities.find(
      (item) =>
        item.toLowerCase() === value.toLowerCase()
    );

    if (matchedCity) {
      selectCity(matchedCity);
      return;
    }

    setSearch(value);
    setDebouncedSearch(value);
    setShowSuggestions(false);
    setPage(1);
  }

  function resetFilters() {
    setSearch('');
    setCity('');
    setDebouncedSearch('');
    setDebouncedCity('');
    setFeatured(false);
    setSort('upcoming');
    setPage(1);
    setShowSuggestions(false);
    setShowCitySuggestions(false);
    setSearchParams({});
  }

  const matchingCities = availableCities
    .filter((item) =>
      item.toLowerCase().startsWith(
        search.trim().toLowerCase()
      )
    )
    .slice(0, 5);

  const filteredCities = availableCities
    .filter((item) =>
      item.toLowerCase().includes(
        city.trim().toLowerCase()
      )
    )
    .slice(0, 8);

  const sortedEvents = [...events].sort((a, b) => {
    if (sort === 'price-low') {
      return a.price - b.price;
    }

    if (sort === 'price-high') {
      return b.price - a.price;
    }

    return new Date(a.eventDate) - new Date(b.eventDate);
  });

  return (
    <div className="page-container py-8 md:py-10">

      {/* Page Heading */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-30 rounded-3xl
          border border-white/10 bg-gradient-to-br
          from-primary/20 via-surface to-background
          p-6 md:p-9 mb-7"
      >

        {/* Decorative background only */}

        <div className="absolute inset-0
          overflow-hidden rounded-3xl pointer-events-none"
        >
          <div className="ambient-glow right-0 top-0" />
        </div>

        <div className="relative">

          <p className="flex items-center gap-2
            text-primary-light text-[11px]
            tracking-[0.18em] font-bold mb-3"
          >
            <Sparkles size={15} />
            DISCOVER SOMETHING EXTRAORDINARY
          </p>

          <h1 className="text-3xl md:text-5xl font-extrabold">
            Explore{' '}
            <span className="gradient-text">Events.</span>
          </h1>

          <p className="text-muted text-sm
            mt-3 max-w-xl leading-6"
          >
            Discover upcoming concerts, sports, festivals,
            comedy shows and unforgettable live experiences.
          </p>

          {/* Main Search */}

          <div
            ref={searchRef}
            className="relative max-w-2xl mt-6"
          >

            <div className="relative">

              <Search
                size={20}
                className="absolute left-4 top-1/2
                  -translate-y-1/2 text-muted
                  pointer-events-none"
              />

              <input
                type="text"
                value={search}
                onFocus={() => {
                  setShowSuggestions(true);
                  setShowCitySuggestions(false);
                }}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setShowSuggestions(false);
                  }

                  if (e.key === 'Enter') {
                    if (
                      search.trim() &&
                      matchingCities.length === 1
                    ) {
                      selectCity(matchingCities[0]);
                    } else {
                      setDebouncedSearch(search.trim());
                      setPage(1);
                      setShowSuggestions(false);
                    }
                  }
                }}
                placeholder="Search events, venues or cities..."
                aria-label="Search events"
                autoComplete="off"
                className="input-field w-full
                  pl-12 pr-12 text-sm"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearch('');
                    setDebouncedSearch('');
                    setShowSuggestions(false);
                    setPage(1);
                  }}
                  className="absolute right-4 top-1/2
                    -translate-y-1/2 text-muted
                    hover:text-white transition"
                >
                  <X size={18} />
                </button>
              )}

            </div>

            {/* Search Autocomplete */}

            <AnimatePresence>

              {showSuggestions && search.trim() && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-0 right-0
                    mt-2 z-50 bg-[#20212b] border
                    border-white/15 rounded-2xl
                    shadow-2xl"
                >

                  {/* City recommendations */}

                  {matchingCities.length > 0 && (
                    <div className="p-3">

                      <p className="text-[10px] font-bold
                        tracking-widest text-muted px-2 mb-2"
                      >
                        SUGGESTED LOCATIONS
                      </p>

                      {matchingCities.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => selectCity(item)}
                          className="flex items-center
                            gap-3 w-full p-3 rounded-xl
                            text-left hover:bg-primary/10
                            transition-colors"
                        >

                          <div className="w-9 h-9
                            rounded-lg bg-primary/15
                            flex items-center justify-center"
                          >
                            <MapPin
                              size={18}
                              className="text-primary-light"
                            />
                          </div>

                          <div className="flex-1">
                            <p className="text-sm font-bold">
                              {item}
                            </p>

                            <p className="text-xs text-muted mt-1">
                              Explore events in {item}
                            </p>
                          </div>

                          <ChevronRight
                            size={16}
                            className="text-muted"
                          />

                        </button>
                      ))}

                    </div>
                  )}

                  {/* Existing event suggestions */}

                  <div className="relative">

                    <SearchSuggestions
                      query={search}
                      onSelect={selectSearchSuggestion}
                    />

                  </div>

                </motion.div>
              )}

            </AnimatePresence>

          </div>

        </div>
      </motion.div>

      {/* Category Filters */}

      <div className="flex flex-wrap gap-2.5 mb-6">

        {categories.map(({ name, icon: Icon }) => (
          <motion.button
            key={name}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => selectCategory(name)}
            className={`flex items-center gap-2
              rounded-full px-4 py-2.5 text-sm
              font-semibold border transition-all
              ${
                category === name
                  ? 'bg-primary border-primary text-white shadow-lg shadow-primary/20'
                  : 'bg-surface border-white/10 text-muted hover:text-white hover:border-primary/50'
              }`}
          >
            <Icon size={16} />
            {name}
          </motion.button>
        ))}

      </div>

      {/* Additional Filters */}

      <div className="glass-panel relative z-20 p-4 mb-7">

        <div className="flex flex-wrap items-center gap-3">

          <div className="flex items-center gap-2
            text-sm font-bold"
          >
            <SlidersHorizontal
              size={17}
              className="text-primary-light"
            />
            Filters
          </div>

          {/* City Filter with Autocomplete */}

          <div
            ref={cityRef}
            className="relative flex-1 min-w-40"
          >

            <MapPin
              size={17}
              className="absolute left-3 top-1/2
                -translate-y-1/2 text-muted
                pointer-events-none"
            />

            <input
              value={city}
              onFocus={() => {
                setShowCitySuggestions(true);
                setShowSuggestions(false);
              }}
              onChange={(e) => {
                setCity(e.target.value);
                setShowCitySuggestions(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setShowCitySuggestions(false);
                }

                if (
                  e.key === 'Enter' &&
                  filteredCities.length > 0
                ) {
                  selectCity(filteredCities[0]);
                }
              }}
              placeholder="Select city"
              aria-label="Filter by city"
              autoComplete="off"
              className="input-field w-full
                pl-10 pr-12 text-sm"
            />

            {city && (
              <button
                type="button"
                aria-label="Clear city"
                onClick={() => {
                  setCity('');
                  setDebouncedCity('');
                  setPage(1);
                  setShowCitySuggestions(true);
                }}
                className="absolute right-3 top-1/2
                  -translate-y-1/2 text-muted
                  hover:text-white"
              >
                <X size={16} />
              </button>
            )}

            <AnimatePresence>

              {showCitySuggestions && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="absolute top-full left-0 right-0
                    mt-2 z-50 bg-[#20212b]
                    border border-white/15 rounded-xl
                    shadow-2xl p-2 max-h-72 overflow-y-auto"
                >

                  <p className="px-3 py-2 text-[10px]
                    font-bold tracking-widest text-muted"
                  >
                    {city ? 'MATCHING CITIES' : 'AVAILABLE CITIES'}
                  </p>

                  {filteredCities.length > 0 ? (
                    filteredCities.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => selectCity(item)}
                        className="flex items-center gap-3
                          w-full p-3 rounded-lg
                          text-sm text-left
                          hover:bg-primary/15 transition"
                      >
                        <MapPin
                          size={16}
                          className="text-primary-light"
                        />
                        {item}
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-muted p-3">
                      No matching cities found.
                    </p>
                  )}

                </motion.div>
              )}

            </AnimatePresence>

          </div>

          {/* Sorting */}

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort current page"
            className="input-field text-sm"
          >
            <option value="upcoming">
              Upcoming first
            </option>

            <option value="price-low">
              Price: Low to High
            </option>

            <option value="price-high">
              Price: High to Low
            </option>
          </select>

          <label className="flex items-center gap-2
            text-xs text-muted cursor-pointer"
          >
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => {
                setFeatured(e.target.checked);
                setPage(1);
              }}
              className="accent-primary w-4 h-4"
            />
            Featured only
          </label>

          <button
            onClick={resetFilters}
            className="text-sm text-primary-light
              font-semibold hover:text-white transition"
          >
            Reset
          </button>

        </div>

        {/* Active city filter */}

        {debouncedCity && (
          <div className="flex flex-wrap gap-2 mt-4">

            <button
              onClick={() => {
                setCity('');
                setDebouncedCity('');
                setPage(1);
              }}
              className="flex items-center gap-2
                rounded-full bg-primary/15
                border border-primary/30
                px-3 py-1.5 text-xs text-primary-light"
            >
              <MapPin size={13} />
              {debouncedCity}
              <X size={13} />
            </button>

          </div>
        )}

      </div>

      {/* Results Heading */}

      <div className="flex flex-wrap justify-between
        items-center gap-3 mb-5"
      >

        <h2 className="text-xl md:text-2xl font-extrabold">

          {category === 'All'
            ? 'All Events'
            : `${category} Events`}

          {debouncedCity && (
            <span className="text-primary-light">
              {' '}in {debouncedCity}
            </span>
          )}

        </h2>

        {!loading && !error && (
          <p className="text-xs text-muted">
            {total !== null
              ? `${total} events found`
              : `${events.length} events on this page`}
          </p>
        )}

      </div>

      {/* Results */}

      {loading ? (

        <div className="grid grid-cols-1 sm:grid-cols-2
          lg:grid-cols-3 xl:grid-cols-4 gap-5"
        >

          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="glass-panel overflow-hidden"
            >

              <div className="skeleton h-48" />

              <div className="p-4 space-y-3">
                <div className="skeleton h-5 w-3/4" />
                <div className="skeleton h-4 w-1/2" />
                <div className="skeleton h-9 w-full" />
              </div>

            </div>
          ))}

        </div>

      ) : error ? (

        <div className="glass-panel text-center p-10">

          <h3 className="text-lg font-bold text-red-400">
            Unable to load events
          </h3>

          <p className="text-sm text-muted mt-3">
            {error}
          </p>

          <button
            onClick={() => setReload((value) => value + 1)}
            className="btn-secondary mt-5"
          >
            <RefreshCw size={16} />
            Try Again
          </button>

        </div>

      ) : sortedEvents.length === 0 ? (

        <div className="glass-panel text-center p-12">

          <CalendarX
            size={42}
            className="mx-auto text-primary-light mb-4"
          />

          <h3 className="text-xl font-bold">
            No events found
          </h3>

          <p className="text-sm text-muted mt-3">
            Try another search or change your filters.
          </p>

          <button
            onClick={resetFilters}
            className="btn-primary mt-6"
          >
            Clear Filters
          </button>

          {page > 1 && (
            <button
              onClick={() => setPage((value) => value - 1)}
              className="btn-secondary mt-6 ml-3"
            >
              Previous Page
            </button>
          )}

        </div>

      ) : (

        <>

          <div className="grid grid-cols-1 sm:grid-cols-2
            lg:grid-cols-3 xl:grid-cols-4 gap-5"
          >

            {sortedEvents.map((event, index) => (
              <EventCard
                key={event._id || event.id}
                event={event}
                index={index}
              />
            ))}

          </div>

          {/* Pagination */}

          <div className="flex justify-center items-center
            gap-4 mt-9"
          >

            <button
              disabled={page <= 1}
              onClick={() => {
                setPage((value) => value - 1);

                window.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                });
              }}
              className="btn-secondary disabled:opacity-30
                disabled:cursor-not-allowed"
            >
              <ChevronLeft size={17} />
              Previous
            </button>

            <span className="text-xs font-bold">
              Page {page} of {totalPages}
            </span>

            <button
              disabled={page >= totalPages}
              onClick={() => {
                setPage((value) => value + 1);

                window.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                });
              }}
              className="btn-secondary disabled:opacity-30
                disabled:cursor-not-allowed"
            >
              Next
              <ChevronRight size={17} />
            </button>

          </div>

        </>

      )}

    </div>
  );
}