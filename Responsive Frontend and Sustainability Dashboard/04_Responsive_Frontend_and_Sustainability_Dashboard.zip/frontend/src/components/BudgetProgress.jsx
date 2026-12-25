import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function BudgetProgress({ label, used, limit, percent, exceeded }) {
  const clamped = Math.min(percent || 0, 100);
  const barColor = exceeded
    ? 'bg-gradient-to-r from-rose-500 to-red-600'
    : percent >= 80
    ? 'bg-gradient-to-r from-amber-400 to-orange-500'
    : 'bg-gradient-to-r from-emerald-500 to-teal-500';

  const remaining = Math.max(limit - used, 0);
  const over = Math.max(used - limit, 0);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className="font-bold text-slate-900">
          {used} <span className="text-slate-400 font-medium">/ {limit} kg CO₂e</span>
        </span>
      </div>
      <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden p-0.5">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        {exceeded ? (
          <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
            <AlertTriangle className="w-3.5 h-3.5" />
            Exceeded by {over.toFixed(2)} kg CO₂e
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {remaining.toFixed(2)} kg CO₂e remaining
          </span>
        )}
        <span className={`font-bold ${exceeded ? 'text-rose-600' : 'text-slate-600'}`}>
          {percent}%
        </span>
      </div>
    </div>
  );
}
