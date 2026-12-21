import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

import TrendingEvents from '../components/events/TrendingEvents';
import CategorySection from '../components/events/CategorySection';

import {
  ArrowRight,
  Sparkles,
  Play,
  ShieldCheck,
  Zap,
  Ticket,
  Search,
  Armchair,
  CreditCard,
  TicketCheck,
  ChevronDown,
} from 'lucide-react';

const features = [
  {
    icon: Zap,
    title: 'Real-Time',
    text: 'Live seat availability',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Booking',
    text: 'Protected reservations',
  },
  {
    icon: Ticket,
    title: 'Digital Tickets',
    text: 'Unique QR tickets',
  },
];

const steps = [
  {
    icon: Search,
    title: 'Discover',
    text: 'Find an event that matches your interests.',
  },
  {
    icon: Armchair,
    title: 'Select Seats',
    text: 'Choose seats with real-time availability.',
  },
  {
    icon: CreditCard,
    title: 'Confirm Booking',
    text: 'Complete checkout within five minutes.',
  },
  {
    icon: TicketCheck,
    title: 'Get Your Ticket',
    text: 'Receive your unique digital QR ticket.',
  },
];

const faqs = [
  {
    question: 'How long are my seats reserved?',
    answer:
      'Your selected seats are reserved for five minutes. Complete payment before the timer expires to confirm your booking.',
  },
  {
    question: 'Can two people book the same seat?',
    answer:
      'SeatLock uses atomic database operations and transactions to prevent conflicting reservations and duplicate bookings.',
  },
  {
    question: 'Where can I find my tickets?',
    answer:
      'After successful payment, your digital QR ticket is generated automatically and can be accessed from My Bookings.',
  },
  {
    question: 'Will I be charged real money?',
    answer:
      'No. SeatLock currently uses simulated payments for demonstration and testing.',
  },
];

export default function Home() {
  const [openFaq, setOpenFaq] = useState(null);

  function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }

  return (
    <>
      {/* HERO */}

      <section className="relative isolate overflow-hidden
        min-h-[460px] lg:min-h-[520px]
        flex items-center"
      >

        <motion.div
          initial={{ scale: 1.06 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.8 }}
          className="absolute inset-0 -z-30"
        >
          <img
            src="https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=2000&q=90"
            alt="Live concert experience"
            className="w-full h-full object-cover"
            fetchPriority="high"
          />
        </motion.div>

        <div className="absolute inset-0 hero-overlay -z-20" />

        <div className="ambient-glow top-0 right-0 -z-10" />

        <div className="page-container relative py-10 md:py-12">

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-[720px]"
          >

            <div className="inline-flex items-center gap-2
              rounded-full border border-primary/30
              bg-primary/10 px-3 py-1.5 mb-5"
            >
              <Sparkles
                size={14}
                className="text-primary-light"
              />

              <span className="text-[10px] font-bold
                tracking-[0.18em] text-primary-light"
              >
                THE EXPERIENCE STARTS HERE
              </span>
            </div>

            {/* PREMIUM HERO TYPOGRAPHY */}

            <h1 className="hero-title">
              Don't just watch.

              <span className="hero-title-accent gradient-text">
                Be there.
              </span>
            </h1>

            <p className="max-w-lg text-sm md:text-base
              text-gray-300 leading-7 mt-5"
            >
              Discover incredible live experiences,
              find your perfect seat, and make every
              moment count.
            </p>

            <div className="flex flex-wrap gap-3 mt-6">

              <Link to="/events" className="btn-primary">
                Explore Events
                <ArrowRight size={17} />
              </Link>

              <button
                type="button"
                onClick={() =>
                  scrollToSection('how-it-works')
                }
                className="btn-secondary"
              >
                <Play size={15} />
                How It Works
              </button>

            </div>

            {/* PLATFORM FEATURES */}

            <div className="grid grid-cols-1 sm:grid-cols-3
              gap-4 mt-8 pt-5 border-t border-white/10"
            >

              {features.map(({ icon: Icon, title, text }) => (
                <motion.div
                  key={title}
                  whileHover={{ y: -3 }}
                  className="flex items-center gap-3"
                >

                  <div className="w-10 h-10 shrink-0
                    rounded-xl bg-primary/15
                    border border-primary/20
                    flex items-center justify-center"
                  >
                    <Icon
                      size={19}
                      className="text-primary-light"
                    />
                  </div>

                  <div>
                    <p className="text-sm font-bold">
                      {title}
                    </p>

                    <p className="text-[11px] text-muted mt-1">
                      {text}
                    </p>
                  </div>

                </motion.div>
              ))}

            </div>

          </motion.div>

        </div>
      </section>

      {/* TRENDING EVENTS */}

      <TrendingEvents />

      {/* CATEGORIES */}

      <CategorySection />

      {/* HOW IT WORKS */}

      <section
        id="how-it-works"
        className="page-container section-spacing scroll-mt-24"
      >

        <div className="text-center mb-7">

          <p className="text-primary-light text-[10px]
            tracking-[0.18em] font-bold mb-3"
          >
            SIMPLE. SEAMLESS. SECURE.
          </p>

          <h2 className="text-2xl md:text-3xl font-extrabold">
            Your next experience in four steps
          </h2>

          <p className="text-sm text-muted mt-3">
            From discovering an event to receiving your ticket.
          </p>

        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2
          lg:grid-cols-4 gap-4"
        >

          {steps.map(({ icon: Icon, title, text }, index) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className="glass-panel interactive-tile
                relative p-5"
            >

              <span className="absolute right-4 top-4
                text-3xl font-extrabold text-white/10"
              >
                0{index + 1}
              </span>

              <div className="w-11 h-11 rounded-xl
                bg-primary/15 flex items-center
                justify-center mb-4"
              >
                <Icon
                  size={22}
                  className="text-primary-light"
                />
              </div>

              <h3 className="text-base font-bold">
                {title}
              </h3>

              <p className="text-muted text-xs
                leading-6 mt-2"
              >
                {text}
              </p>

            </motion.div>
          ))}

        </div>
      </section>

      {/* FAQ */}

      <section className="page-container section-spacing">

        <div className="grid lg:grid-cols-[1fr_1.5fr]
          gap-8 items-start"
        >

          <div>

            <p className="text-primary-light text-[10px]
              tracking-[0.18em] font-bold mb-3"
            >
              GOOD TO KNOW
            </p>

            <h2 className="text-2xl md:text-3xl
              font-extrabold leading-tight"
            >
              Frequently asked questions.
            </h2>

            <p className="text-sm text-muted
              leading-6 mt-3 max-w-sm"
            >
              Everything you need to know before
              booking your next experience.
            </p>

            <Link
              to="/events"
              className="inline-flex items-center gap-2
                text-primary-light font-semibold mt-5"
            >
              Explore Events
              <ArrowRight size={15} />
            </Link>

          </div>

          <div className="space-y-3">

            {faqs.map((faq, index) => {
              const expanded = openFaq === index;

              return (
                <div
                  key={faq.question}
                  className={`rounded-xl border
                    transition-colors ${
                      expanded
                        ? 'border-primary/40 bg-primary/5'
                        : 'border-white/10 bg-surface/50'
                    }`}
                >

                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`faq-answer-${index}`}
                    onClick={() =>
                      setOpenFaq(expanded ? null : index)
                    }
                    className="flex items-center
                      justify-between gap-4
                      w-full p-4 text-left"
                  >

                    <span className="text-sm font-semibold">
                      {faq.question}
                    </span>

                    <motion.span
                      animate={{
                        rotate: expanded ? 180 : 0,
                      }}
                    >
                      <ChevronDown
                        size={17}
                        className="text-primary-light"
                      />
                    </motion.span>

                  </button>

                  <AnimatePresence initial={false}>

                    {expanded && (
                      <motion.div
                        id={`faq-answer-${index}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{
                          height: 'auto',
                          opacity: 1,
                        }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <p className="px-4 pb-4
                          text-sm text-muted leading-6"
                        >
                          {faq.answer}
                        </p>
                      </motion.div>
                    )}

                  </AnimatePresence>

                </div>
              );
            })}

          </div>

        </div>
      </section>

      {/* FINAL CTA */}

      <section className="page-container pt-4 pb-12">

        <div className="relative overflow-hidden
          rounded-2xl border border-primary/25
          bg-gradient-to-br from-primary/20
          via-surface to-background
          text-center px-6 py-10"
        >

          <div className="ambient-glow -top-40 -right-20" />

          <div className="relative">

            <div className="w-12 h-12 rounded-xl
              bg-primary/15 flex items-center
              justify-center mx-auto mb-4"
            >
              <Ticket
                size={25}
                className="text-primary-light"
              />
            </div>

            <h2 className="text-2xl md:text-3xl
              font-extrabold"
            >
              The best moments happen live.
            </h2>

            <p className="text-sm text-muted mt-3 mb-5">
              Find your next experience with SeatLock.
            </p>

            <Link to="/events" className="btn-primary">
              Discover Events
              <ArrowRight size={16} />
            </Link>

          </div>

        </div>

      </section>
    </>
  );
}