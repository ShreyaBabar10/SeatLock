import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  Music2,
  Trophy,
  Laugh,
  Drama,
  PartyPopper,
  ArrowUpRight,
  Compass,
} from 'lucide-react';

const categories = [
  {
    name: 'Music',
    icon: Music2,
    description: 'Concerts & live music',
    color: 'text-violet-300',
    background: 'bg-violet-500/15',
    gradient: 'from-violet-500/15',
  },
  {
    name: 'Sports',
    icon: Trophy,
    description: 'Matches & tournaments',
    color: 'text-emerald-300',
    background: 'bg-emerald-500/15',
    gradient: 'from-emerald-500/15',
  },
  {
    name: 'Comedy',
    icon: Laugh,
    description: 'Stand-up & laughter',
    color: 'text-yellow-300',
    background: 'bg-yellow-500/15',
    gradient: 'from-yellow-500/15',
  },
  {
    name: 'Theatre',
    icon: Drama,
    description: 'Stage & performances',
    color: 'text-pink-300',
    background: 'bg-pink-500/15',
    gradient: 'from-pink-500/15',
  },
  {
    name: 'Festivals',
    icon: PartyPopper,
    description: 'Celebrate together',
    color: 'text-orange-300',
    background: 'bg-orange-500/15',
    gradient: 'from-orange-500/15',
  },
];

export default function CategorySection() {
  return (
    <section className="page-container section-spacing">

      <div className="mb-5">

        <p className="flex items-center gap-2
          text-primary-light text-[10px]
          tracking-[0.18em] font-bold mb-2"
        >
          <Compass size={15} />
          FIND YOUR KIND OF EXPERIENCE
        </p>

        <h2 className="text-2xl md:text-3xl font-extrabold">
          Explore by Category
        </h2>

        <p className="text-sm text-muted mt-2">
          Something for every mood and every moment.
        </p>

      </div>

      <div className="grid grid-cols-2
        sm:grid-cols-3 lg:grid-cols-5 gap-3"
      >

        {categories.map((category, index) => {
          const Icon = category.icon;

          return (
            <motion.div
              key={category.name}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.06 }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.97 }}
            >

              <Link
                to={`/events?category=${encodeURIComponent(
                  category.name
                )}`}
                className={`group relative block
                  h-full overflow-hidden rounded-2xl
                  border border-white/10
                  hover:border-primary/40
                  bg-gradient-to-br
                  ${category.gradient}
                  via-surface to-background
                  p-4 md:p-5 transition-colors`}
              >

                <ArrowUpRight
                  size={17}
                  className="absolute top-4 right-4
                    text-muted group-hover:text-white
                    group-hover:translate-x-0.5
                    group-hover:-translate-y-0.5
                    transition-all"
                />

                <div className={`w-12 h-12 rounded-xl
                  flex items-center justify-center
                  ${category.background}
                  mb-5`}
                >
                  <Icon
                    size={25}
                    className={category.color}
                  />
                </div>

                <h3 className="text-base font-extrabold">
                  {category.name}
                </h3>

                <p className="text-[11px]
                  text-muted leading-5 mt-1"
                >
                  {category.description}
                </p>

                <p className={`text-xs font-semibold
                  mt-4 ${category.color}`}
                >
                  Explore events
                </p>

              </Link>

            </motion.div>
          );
        })}

      </div>

    </section>
  );
}