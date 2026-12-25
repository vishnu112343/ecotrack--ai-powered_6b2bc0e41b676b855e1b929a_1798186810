import React from 'react';
import { Car, Utensils, Zap } from 'lucide-react';

const CONFIG = {
  transportation: {
    label: 'Transportation',
    icon: Car,
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  food: {
    label: 'Food',
    icon: Utensils,
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  energy: {
    label: 'Energy',
    icon: Zap,
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export default function CategoryBadge({ category, showLabel = true }) {
  const cfg = CONFIG[category] || CONFIG.energy;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${cfg.classes}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {showLabel && cfg.label}
    </span>
  );
}

export function getCategoryIcon(category) {
  return (CONFIG[category] || CONFIG.energy).icon;
}

export function getCategoryColor(category) {
  if (category === 'transportation') return '#0284c7';
  if (category === 'food') return '#d97706';
  return '#16a34a';
}
