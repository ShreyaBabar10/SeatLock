import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  CalendarDays,
  MapPin,
  ArrowUpRight,
  Ticket,
  Sparkles,
  Music2,
  Trophy,
  Laugh,
  Drama,
  PartyPopper,
  Eye,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';

import {
  formatCurrency,
  formatDate,
} from '../../utils/formatters';

const fallbackImage =
  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800&q=80';

const categoryStyles = {
  Music: {
    icon: Music2,
    color: 'text-violet-300',
  },
  Sports: {
    icon: Trophy,
    color: 'text-emerald-300',
  },
  Comedy: {
    icon: Laugh,
    color: 'text-yellow-300',
  },
  Theatre: {
    icon: Drama,
    color: 'text-pink-300',
  },
  Festivals: {
    icon: PartyPopper,
    color: 'text-orange-300',
  },
};

export default function EventCard({ event, index = 0 }) {
  const [imageFailed, setImageFailed] = useState(false);

  const { isAdmin } = useAuth();

  const category =
    categoryStyles[event.category] || {
      icon: Ticket,
      color: 'text-primary-light',
    };

  const CategoryIcon = category.icon;

  return (
    <motion.article
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{
        duration: 0.3,
        delay: Math.min(index * 0.05, 0.25),
      }}
      className="event-card group"
    >

      <Link
        to={`/events/${event._id || event.id}`}
        className="flex flex-col h-full"
      >

        {/* EVENT IMAGE */}

        <div className="relative h-44 md:h-48
          overflow-hidden bg-surface shrink-0"
        >

          {!imageFailed ? (
            <img
              src={event.imageUrl || fallbackImage}
              alt={event.title}
              className="w-full h-full object-cover"
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="w-full h-full flex
              items-center justify-center
              bg-gradient-to-br from-primary/20
              to-background"
            >
              <CategoryIcon
                size={44}
                className="text-primary-light"
              />
            </div>
          )}

          <div className="absolute inset-0
            bg-gradient-to-t from-black/90
            via-transparent to-black/20"
          />

          {/* CATEGORY */}

          <span className={`absolute top-3 left-3
            flex items-center gap-1.5 rounded-lg
            bg-black/60 backdrop-blur-md
            px-2.5 py-1.5 text-[10px]
            font-bold ${category.color}`}
          >
            <CategoryIcon size={13} />
            {event.category}
          </span>

          {/* FEATURED */}

          {event.isFeatured && (
            <span className="absolute top-3 right-3
              flex items-center gap-1
              rounded-lg bg-primary
              px-2 py-1.5 text-[10px] font-bold"
            >
              <Sparkles size={11} />
              Featured
            </span>
          )}

          {/* EVENT DATE */}

          <div className="absolute bottom-3 left-3
            flex items-center gap-2
            text-xs font-medium"
          >
            <CalendarDays size={14} />
            {formatDate(event.eventDate)}
          </div>

          {/* HOVER ARROW */}

          <div className="absolute bottom-3 right-3
            w-8 h-8 rounded-full bg-white/10
            backdrop-blur-md flex items-center
            justify-center opacity-0
            translate-y-2 group-hover:opacity-100
            group-hover:translate-y-0
            transition-all duration-200"
          >
            <ArrowUpRight size={17} />
          </div>

        </div>

        {/* EVENT INFORMATION */}

        <div className="p-4 flex flex-col flex-1">

          <h3 className="text-base font-extrabold
            leading-snug line-clamp-2
            group-hover:text-primary-light
            transition-colors"
          >
            {event.title}
          </h3>

          <div className="flex items-center gap-1.5
            text-xs text-muted mt-2.5"
          >
            <MapPin
              size={14}
              className="shrink-0 text-primary-light"
            />

            <span className="truncate">
              {event.venue}, {event.city}
            </span>
          </div>

          <div className="flex-1 min-h-4" />

          {/* PRICING */}

          <div className="flex items-center
            justify-between gap-2
            border-t border-white/10 pt-3"
          >

            <div>
              <p className="text-[10px] text-muted">
                Starting from
              </p>

              <p className="text-lg font-extrabold mt-0.5">
                {formatCurrency(event.price)}
              </p>
            </div>

            {/* ROLE-BASED EVENT ACTION */}

            <motion.div
              whileTap={{ scale: 0.94 }}
              className="flex items-center gap-1.5
                rounded-lg bg-primary/15
                px-3 py-2.5 text-xs font-bold
                text-primary-light
                group-hover:bg-primary
                group-hover:text-white
                transition-colors"
            >
              {isAdmin ? (
                <>
                  <Eye size={14} />
                  View Event
                </>
              ) : (
                <>
                  <Ticket size={14} />
                  Book
                </>
              )}

              <ArrowUpRight size={13} />
            </motion.div>

          </div>

        </div>

      </Link>

    </motion.article>
  );
}