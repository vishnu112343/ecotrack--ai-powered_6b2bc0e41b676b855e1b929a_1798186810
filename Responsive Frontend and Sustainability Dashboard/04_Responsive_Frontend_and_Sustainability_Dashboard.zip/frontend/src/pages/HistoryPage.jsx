import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, TrendingDown, TrendingUp, AlertCircle, Filter } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import EmissionHeatmap from '../components/EmissionHeatmap';
import CategoryBadge from '../components/CategoryBadge';
import SourceBadge from '../components/SourceBadge';
import EmptyState from '../components/EmptyState';

export default function HistoryPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    start_date: '',
    end_date: '',
    category: 'all',
  });

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const { data: res } = await api.get('/api/history', {
        params: {
          start_date: filters.start_date || undefined,
          end_date: filters.end_date || undefined,
          category: filters.category !== 'all' ? filters.category : undefined,
          heatmap_days: 112,
        },
      });
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const clearFilters = () => setFilters({ start_date: '', end_date: '', category: 'all' });

  const renderDelta = (deltaKg, deltaPct) => {
    if (deltaPct === 0 && deltaKg === 0) {
      return <span className="text-xs text-slate-400">No prior period baseline yet</span>;
    }
    const lower = deltaKg <= 0;
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-bold ${lower ? 'text-emerald-600' : 'text-rose-600'}`}>
        {lower ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
        {lower ? '' : '+'}{deltaKg} kg ({deltaPct > 0 ? `+${deltaPct}` : deltaPct}%)
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Historical Tracking &amp; Heatmap
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Explore emission intensity over time, compare periods, and identify your highest-impact activities.
        </p>
      </div>

      {/* Period Comparisons */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="eco-card p-5 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">This Week vs Last</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {data.comparisons.this_week_kg} <span className="text-xs font-medium text-slate-500">kg CO₂e</span>
            </p>
            {renderDelta(data.comparisons.week_delta_kg, data.comparisons.week_delta_pct)}
          </div>
          <div className="eco-card p-5 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">This Month vs Last</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {data.comparisons.this_month_kg} <span className="text-xs font-medium text-slate-500">kg CO₂e</span>
            </p>
            {renderDelta(data.comparisons.month_delta_kg, data.comparisons.month_delta_pct)}
          </div>
          <div className="eco-card p-5 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Filtered Total</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {data.summary.total_co2_kg} <span className="text-xs font-medium text-slate-500">kg CO₂e</span>
            </p>
            <p className="text-xs text-slate-500">{data.summary.count} logged records</p>
          </div>
          <div className="eco-card p-5 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Daily Average</p>
            <p className="text-2xl font-extrabold text-slate-900">
              {data.summary.daily_average_kg} <span className="text-xs font-medium text-slate-500">kg/day</span>
            </p>
            <p className="text-xs text-slate-500">Across {data.summary.active_days} active days</p>
          </div>
        </div>
      )}

      {/* Heatmap Card */}
      <div className="eco-card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">16-Week Carbon Emission Heatmap</h2>
            <p className="text-xs text-slate-500">Daily intensity scaled relative to your personal carbon budget</p>
          </div>
        </div>
        {data ? (
          <EmissionHeatmap data={data.heatmap} dailyBudget={data.daily_budget_kg} />
        ) : (
          <LoadingSpinner label="Building heatmap..." />
        )}
      </div>

      {/* Filters */}
      <div className="eco-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Filter className="w-4 h-4 text-emerald-700" />
            Filter History
          </div>
          <button onClick={clearFilters} className="text-xs font-semibold text-emerald-700 hover:underline">
            Reset filters
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="eco-label">Start Date</label>
            <input
              type="date"
              value={filters.start_date}
              onChange={(e) => setFilters((f) => ({ ...f, start_date: e.target.value }))}
              className="eco-input"
            />
          </div>
          <div>
            <label className="eco-label">End Date</label>
            <input
              type="date"
              value={filters.end_date}
              onChange={(e) => setFilters((f) => ({ ...f, end_date: e.target.value }))}
              className="eco-input"
            />
          </div>
          <div>
            <label className="eco-label">Category</label>
            <select
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
              className="eco-input"
            >
              <option value="all">All Categories</option>
              <option value="transportation">Transportation</option>
              <option value="food">Food Consumption</option>
              <option value="energy">Household Energy</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Filtering historical records..." />
      ) : data?.activities?.length ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* High-Emission Activities */}
          <div className="lg:col-span-5 eco-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-500" />
              <h2 className="text-base font-bold text-slate-900">Top High-Emission Activities</h2>
            </div>
            <div className="space-y-3">
              {data.high_emission_activities.map((a, i) => (
                <div
                  key={a.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{a.activity_label}</p>
                      <p className="text-xs text-slate-500">
                        {a.activity_date} · {a.quantity} {a.unit}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-rose-600 shrink-0">
                    {Number(a.co2_kg).toFixed(2)} kg
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Filtered Log */}
          <div className="lg:col-span-7 eco-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Activity Timeline ({data.activities.length})</h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
              {data.activities.map((a) => (
                <div key={a.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-emerald-50/30">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryBadge category={a.category} showLabel={false} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{a.activity_label}</p>
                      <p className="text-xs text-slate-500">
                        {a.activity_date} · {a.quantity} {a.unit}
                        {a.notes ? ` · ${a.notes}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <SourceBadge verified={a.source_verified} isDemo={a.is_demo} />
                    <span className="text-sm font-extrabold text-slate-900">
                      {Number(a.co2_kg).toFixed(2)} kg
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          title="No historical records found"
          description="Try clearing your date/category filters or log new activities to build your emission timeline."
        />
      )}
    </div>
  );
}
