import React, { useState } from 'react';

const LEVEL_STYLES = {
  0: 'bg-slate-100 border-slate-200/70',
  1: 'bg-emerald-200 border-emerald-300',
  2: 'bg-emerald-400 border-emerald-500',
  3: 'bg-amber-400 border-amber-500',
  4: 'bg-rose-500 border-rose-600',
};

const LEVEL_LABELS = {
  0: 'No activity logged',
  1: 'Low (≤50% of budget)',
  2: 'Moderate (51–85%)',
  3: 'Near Limit (86–100%)',
  4: 'Over Budget (>100%)',
};

export default function EmissionHeatmap({ data = [], dailyBudget = 12 }) {
  const [hovered, setHovered] = useState(null);

  if (!data.length) {
    return (
      <div className="text-sm text-slate-500 py-6 text-center">
        No calendar data yet. Log activities to populate your emission heatmap.
      </div>
    );
  }

  // Group into columns of 7 days (Mon-Sun)
  const padded = [];
  const firstWeekday = data[0].weekday; // 0=Mon..6=Sun
  for (let i = 0; i < firstWeekday; i++) {
    padded.push(null);
  }
  data.forEach((item) => padded.push(item));

  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }

  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex gap-1.5 items-start">
          <div className="flex flex-col gap-1.5 pr-1.5 text-[10px] font-medium text-slate-400 select-none">
            {dayLabels.map((d) => (
              <div key={d} className="h-4 flex items-center">
                {d}
              </div>
            ))}
          </div>
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1.5">
              {week.map((cell, di) =>
                cell ? (
                  <button
                    key={cell.date}
                    type="button"
                    onMouseEnter={() => setHovered(cell)}
                    onMouseLeave={() => setHovered(null)}
                    onFocus={() => setHovered(cell)}
                    className={`w-4 h-4 rounded-[4px] border transition-transform hover:scale-125 focus:outline-none focus:ring-2 focus:ring-emerald-500 ${LEVEL_STYLES[cell.level]}`}
                    title={`${cell.date}: ${cell.total_co2_kg} kg CO₂e (${cell.activity_count} activities)`}
                  />
                ) : (
                  <div key={`empty-${wi}-${di}`} className="w-4 h-4" />
                )
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div className="text-xs text-slate-600 min-h-[20px]">
          {hovered ? (
            <span>
              <strong className="text-slate-900">{hovered.date}</strong>:{' '}
              <strong>{hovered.total_co2_kg} kg CO₂e</strong> across {hovered.activity_count}{' '}
              {hovered.activity_count === 1 ? 'activity' : 'activities'} — {LEVEL_LABELS[hovered.level]}
            </span>
          ) : (
            <span>Hover a square to inspect daily emissions (budget: {dailyBudget} kg CO₂e/day).</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <span>Low</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              title={LEVEL_LABELS[lvl]}
              className={`w-3.5 h-3.5 rounded-[3px] border inline-block ${LEVEL_STYLES[lvl]}`}
            />
          ))}
          <span>Over</span>
        </div>
      </div>
    </div>
  );
}
