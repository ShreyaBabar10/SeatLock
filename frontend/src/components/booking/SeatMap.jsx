import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';

import {
  Plus,
  Minus,
  Maximize,
  Armchair,
} from 'lucide-react';

import { formatCurrency } from '../../utils/formatters';

const getId = (seat) => String(seat.id || seat._id);

const colors = {
  AVAILABLE: {
    fill: '#123c34',
    stroke: '#24c99a',
    text: '#7ce5c5',
  },
  SELECTED: {
    fill: '#7958ed',
    stroke: '#c4b5fd',
    text: '#ffffff',
  },
  HELD: {
    fill: '#49391e',
    stroke: '#f5b75b',
    text: '#f5b75b',
  },
  BOOKED: {
    fill: '#292a35',
    stroke: '#50525f',
    text: '#777987',
  },
};

export default function SeatMap({
  seats,
  selectedIds,
  onToggle,
  disabled = false,
}) {
  const [zoom, setZoom] = useState(1);

  const rows = useMemo(() => {
    const grouped = new Map();

    for (const seat of seats) {
      if (!grouped.has(seat.row)) {
        grouped.set(seat.row, []);
      }

      grouped.get(seat.row).push(seat);
    }

    return [...grouped.entries()]
      .sort(([a], [b]) =>
        String(a).localeCompare(String(b), undefined, {
          numeric: true,
        })
      )
      .map(([row, rowSeats]) => ({
        row,
        seats: rowSeats.sort(
          (a, b) => a.column - b.column
        ),
      }));

  }, [seats]);

  const selectedSet = new Set(selectedIds);

  const maxColumns = Math.max(
    1,
    ...rows.map((row) => row.seats.length)
  );

  const width = Math.max(900, maxColumns * 34 + 160);
  const height = Math.max(480, rows.length * 45 + 210);

  function changeZoom(amount) {
    setZoom((value) =>
      Math.min(1.8, Math.max(0.7, value + amount))
    );
  }

  return (
    <div className="glass-panel overflow-hidden">

      <div className="flex flex-wrap items-center
        justify-between gap-4 p-5 border-b border-white/10"
      >
        <div className="flex items-center gap-3">

          <Armchair size={22} className="text-primary-light" />

          <div>
            <h2 className="font-bold">
              Seating Map
            </h2>

            <p className="text-xs text-muted mt-1">
              Select your preferred seats
            </p>
          </div>

        </div>

        <div className="flex items-center gap-2">

          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => changeZoom(-0.15)}
            className="p-2 rounded-lg bg-background
              border border-white/10 hover:border-primary"
          >
            <Minus size={17} />
          </button>

          <span className="text-xs text-muted w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => changeZoom(0.15)}
            className="p-2 rounded-lg bg-background
              border border-white/10 hover:border-primary"
          >
            <Plus size={17} />
          </button>

          <button
            type="button"
            aria-label="Reset zoom"
            onClick={() => setZoom(1)}
            className="p-2 rounded-lg bg-background
              border border-white/10 hover:border-primary"
          >
            <Maximize size={17} />
          </button>

        </div>
      </div>

      <div className="overflow-auto max-h-[720px]
        bg-gradient-to-b from-background to-surface"
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{
            width: `${zoom * 100}%`,
            minWidth: `${700 * zoom}px`,
            height: 'auto',
          }}
          aria-label="Interactive event seating map"
        >
          <defs>

            <linearGradient id="stageGradient">
              <stop offset="0%" stopColor="#4c1d95" />
              <stop offset="50%" stopColor="#a78bfa" />
              <stop offset="100%" stopColor="#4c1d95" />
            </linearGradient>

            <filter id="stageGlow">
              <feGaussianBlur stdDeviation="10" />
            </filter>

            <filter id="seatGlow">
              <feGaussianBlur stdDeviation="4" />
            </filter>

          </defs>

          {/* Stage Glow */}

          <rect
            x={width / 2 - 210}
            y="28"
            width="420"
            height="55"
            rx="22"
            fill="#7958ed"
            opacity="0.5"
            filter="url(#stageGlow)"
          />

          <rect
            x={width / 2 - 210}
            y="28"
            width="420"
            height="55"
            rx="18"
            fill="url(#stageGradient)"
            opacity="0.85"
          />

          <text
            x={width / 2}
            y="62"
            textAnchor="middle"
            fill="white"
            fontSize="15"
            fontWeight="800"
            letterSpacing="7"
          >
            STAGE
          </text>

          <text
            x={width / 2}
            y="112"
            textAnchor="middle"
            fill="#9899aa"
            fontSize="11"
            letterSpacing="2"
          >
            FRONT OF STAGE
          </text>

          {/* Seating Rows */}

          {rows.map((row, rowIndex) => {

            const spacing = 32;
            const rowWidth = (row.seats.length - 1) * spacing;

            const baseY = 155 + rowIndex * 45;

            return (
              <g key={row.row}>

                <text
                  x="38"
                  y={baseY + 12}
                  fill="#9899aa"
                  fontSize="12"
                  fontWeight="700"
                >
                  {row.row}
                </text>

                {row.seats.map((seat, seatIndex) => {
                  const id = getId(seat);

                  const selected = selectedSet.has(id);

                  const status = selected
                    ? 'SELECTED'
                    : seat.status;

                  const color =
                    colors[status] || colors.BOOKED;

                  const normalized =
                    row.seats.length > 1
                      ? (
                          seatIndex /
                          (row.seats.length - 1)
                        ) * 2 - 1
                      : 0;

                  const x =
                    width / 2 -
                    rowWidth / 2 +
                    seatIndex * spacing;

                  const y =
                    baseY -
                    Math.pow(normalized, 2) * 23;

                  const selectable =
                    !disabled &&
                    (seat.status === 'AVAILABLE' || selected);

                  function handleSelect() {
                    if (selectable) {
                      onToggle(seat);
                    }
                  }

                  return (
                    <motion.g
                      key={id}
                      role="button"
                      tabIndex={selectable ? 0 : -1}
                      aria-disabled={!selectable}
                      aria-pressed={selected}
                      aria-label={`${seat.seatNumber}, ${seat.section},
                        ${formatCurrency(seat.price)}, ${status}`}
                      onClick={handleSelect}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelect();
                        }
                      }}
                      style={{
                        cursor: selectable
                          ? 'pointer'
                          : 'not-allowed',
                      }}
                      whileHover={selectable
                        ? { scale: 1.12 }
                        : {}}
                      whileTap={selectable
                        ? { scale: 0.9 }
                        : {}}
                    >
                      <title>
                        {seat.seatNumber} | {seat.section} |
                        {formatCurrency(seat.price)} | {status}
                      </title>

                      {selected && (
                        <rect
                          x={x - 13}
                          y={y - 13}
                          width="26"
                          height="26"
                          rx="7"
                          fill="#7958ed"
                          filter="url(#seatGlow)"
                        />
                      )}

                      <rect
                        x={x - 12}
                        y={y - 12}
                        width="24"
                        height="24"
                        rx="6"
                        fill={color.fill}
                        stroke={color.stroke}
                        strokeWidth={selected ? 2 : 1}
                      />

                      <path
                        d={`M ${x - 7} ${y + 7}
                            H ${x + 7}`}
                        stroke={color.stroke}
                        strokeWidth="2"
                        strokeLinecap="round"
                      />

                      <text
                        x={x}
                        y={y + 2}
                        textAnchor="middle"
                        fill={color.text}
                        fontSize="9"
                        fontWeight="700"
                        pointerEvents="none"
                      >
                        {seat.column}
                      </text>
                    </motion.g>
                  );
                })}

                <text
                  x={width - 55}
                  y={baseY + 12}
                  fill="#9899aa"
                  fontSize="12"
                  fontWeight="700"
                >
                  {row.row}
                </text>

              </g>
            );
          })}

        </svg>
      </div>

      {/* Seat Legend */}

      <div className="flex flex-wrap justify-center gap-5
        border-t border-white/10 p-5"
      >
        {Object.entries(colors).map(([status, color]) => (
          <div
            key={status}
            className="flex items-center gap-2 text-xs text-muted"
          >
            <span
              className="w-4 h-4 rounded"
              style={{
                background: color.fill,
                border: `1px solid ${color.stroke}`,
              }}
            />

            {status.charAt(0) + status.slice(1).toLowerCase()}
          </div>
        ))}
      </div>

    </div>
  );
}