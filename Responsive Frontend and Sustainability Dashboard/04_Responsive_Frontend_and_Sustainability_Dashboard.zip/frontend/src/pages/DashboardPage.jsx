import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  CloudRain,
  CalendarDays,
  TrendingDown,
  TrendingUp,
  Car,
  Utensils,
  Zap,
  Sparkles,
  PlusCircle,
  Flame,
  Trophy,
  AlertTriangle,
  FlaskConical,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import EmptyState from '../components/EmptyState';
import BudgetProgress from '../components/BudgetProgress';
import CategoryBadge from '../components/CategoryBadge';
import SourceBadge from '../components/SourceBadge';
import ActivityModal from '../components/ActivityModal';

const PIE_COLORS = ['#0284c7', '#d97706', '#16a34a'];

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [factors, setFactors] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [dashRes, facRes] = await Promise.all([
        api.get('/api/dashboard'),
        api.get('/api/emission-factors'),
      ]);
      setData(dashRes.data);
      setFactors(facRes.data.factors);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLoadDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await api.post('/api/demo/seed');
      toast.success(res.data.message);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDemoLoading(false);
    }
  };

  const handleClearDemo = async () => {
    setDemoLoading(true);
    try {
      const res = await api.delete('/api/demo/clear');
      toast.info(res.data.message);
      await loadDashboard();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDemoLoading(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your sustainability dashboard..." />;
  if (!data) return null;

  const { budget, streaks, latest_recommendation } = data;
  const catMonth = data.category_month_kg || { transportation: 0, food: 0, energy: 0 };
  const pieHasValues = (data.category_breakdown || []).some((c) => c.value > 0);
  const radialData = [
    {
      name: 'Daily Budget',
      value: Math.min(budget.daily_percent || 0, 100),
      fill: budget.daily_exceeded ? '#e11d48' : budget.daily_percent >= 80 ? '#f59e0b' : '#16a34a',
    },
  ];

  const reductionTrend =
    data.prev_week_co2_kg > 0 ? (
      <span
        className={`inline-flex items-center gap-1 ${
          data.reduction_percent >= 0 ? 'text-emerald-600' : 'text-rose-600'
        }`}
      >
        {data.reduction_percent >= 0 ? (
          <TrendingDown className="w-3.5 h-3.5" />
        ) : (
          <TrendingUp className="w-3.5 h-3.5" />
        )}
        {Math.abs(data.reduction_percent)}% {data.reduction_percent >= 0 ? 'lower' : 'higher'}
      </span>
    ) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {user?.name?.split(' ')[0] || 'EcoTracker'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your daily CO₂e impact, carbon budget progress, and AI sustainability advice.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {data.has_demo_data && (
            <button
              onClick={handleClearDemo}
              disabled={demoLoading}
              className="eco-btn-secondary text-xs text-rose-700 border-rose-200 hover:bg-rose-50 hover:text-rose-800"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove Demo Data
            </button>
          )}
          <button onClick={() => setModalOpen(true)} className="eco-btn-primary">
            <PlusCircle className="w-4 h-4" />
            Log Activity
          </button>
        </div>
      </div>

      {/* Demo Data Banner */}
      {data.has_demo_data && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-violet-50 border border-violet-200 text-xs sm:text-sm text-violet-900">
          <FlaskConical className="w-4 h-4 text-violet-600 shrink-0" />
          <span>
            <strong>Demonstration Data Active:</strong> Some charts currently include clearly labeled{' '}
            <span className="font-semibold">[DEMO]</span> sample records. Remove them anytime to view only your own entries.
          </span>
        </div>
      )}

      {/* Budget Alerts */}
      {budget.alerts?.length > 0 && (
        <div className="space-y-2">
          {budget.alerts.map((alert, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl border text-sm font-medium ${
                alert.level === 'danger'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{alert.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Empty State Banner when brand new user */}
      {!data.has_data && (
        <EmptyState
          title="No activities logged yet"
          description="Your charts will display real database calculations once you add your first activity. Start by logging today's trip, meal, or energy usage — or optionally load clearly labeled demonstration data."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button onClick={() => setModalOpen(true)} className="eco-btn-primary">
                <PlusCircle className="w-4 h-4" />
                Log First Activity
              </button>
              <button onClick={handleLoadDemo} disabled={demoLoading} className="eco-btn-secondary">
                <FlaskConical className="w-4 h-4 text-violet-600" />
                {demoLoading ? 'Loading Demo...' : 'Load Sample Data (Demo)'}
              </button>
            </div>
          }
        />
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Today's Emissions"
          value={data.today_co2_kg.toFixed(2)}
          unit="kg CO₂e"
          subtitle={`Daily budget: ${budget.daily_budget_kg} kg`}
          icon={CloudRain}
          accent={budget.daily_exceeded ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Weekly Emissions"
          value={data.week_co2_kg.toFixed(2)}
          unit="kg CO₂e"
          subtitle={data.prev_week_co2_kg > 0 ? `Prev week: ${data.prev_week_co2_kg} kg` : 'Current week (Mon–Sun)'}
          trend={reductionTrend}
          icon={CalendarDays}
          accent="sky"
        />
        <StatCard
          title="Monthly Emissions"
          value={data.month_co2_kg.toFixed(2)}
          unit="kg CO₂e"
          subtitle={`Monthly budget: ${budget.monthly_budget_kg} kg`}
          icon={TrendingDown}
          accent="teal"
        />
        <StatCard
          title="Streak & Badges"
          value={`${streaks?.current_streak || 0}d`}
          unit="streak"
          subtitle={`${data.badges_unlocked}/${data.badges_total} badges unlocked`}
          icon={Flame}
          accent="amber"
          trend={
            <Link to="/achievements" className="text-emerald-700 hover:underline inline-flex items-center gap-0.5">
              <Trophy className="w-3 h-3" /> View
            </Link>
          }
        />
      </div>

      {/* Category Breakdown Mini Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="eco-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <Car className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Transportation (Month)</p>
            <p className="text-xl font-extrabold text-slate-900">{catMonth.transportation.toFixed(2)} <span className="text-xs font-semibold text-slate-500">kg CO₂e</span></p>
          </div>
        </div>
        <div className="eco-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Food Consumption (Month)</p>
            <p className="text-xl font-extrabold text-slate-900">{catMonth.food.toFixed(2)} <span className="text-xs font-semibold text-slate-500">kg CO₂e</span></p>
          </div>
        </div>
        <div className="eco-card p-4 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Household Energy (Month)</p>
            <p className="text-xl font-extrabold text-slate-900">{catMonth.energy.toFixed(2)} <span className="text-xs font-semibold text-slate-500">kg CO₂e</span></p>
          </div>
        </div>
      </div>

      {/* Charts Row 1: Daily Line + Budget Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 eco-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Daily CO₂e Emissions (Last 14 Days)</h2>
              <p className="text-xs text-slate-500">Compared against your daily carbon budget line</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.daily_series} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} unit=" kg" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #d1fae5', boxShadow: '0 10px 25px rgba(0,0,0,0.08)' }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Emissions (kg)"
                  stroke="#16a34a"
                  strokeWidth={3}
                  dot={{ r: 3.5, fill: '#16a34a' }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="budget"
                  name="Daily Budget (kg)"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Carbon Budget Radial Chart Card */}
        <div className="lg:col-span-4 eco-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Carbon Budget Progress</h2>
              <p className="text-xs text-slate-500">Live daily &amp; monthly usage</p>
            </div>
            <Link to="/budget" className="text-xs font-semibold text-emerald-700 hover:underline">
              Edit
            </Link>
          </div>

          <div className="h-44 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="50%"
                innerRadius="72%"
                outerRadius="100%"
                barSize={14}
                data={radialData}
                startAngle={225}
                endAngle={-45}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar background={{ fill: '#f1f5f9' }} dataKey="value" cornerRadius={10} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className={`text-3xl font-extrabold ${budget.daily_exceeded ? 'text-rose-600' : 'text-slate-900'}`}>
                {budget.daily_percent}%
              </span>
              <span className="text-[11px] font-semibold text-slate-500">Daily Budget Used</span>
            </div>
          </div>

          <div className="space-y-4">
            <BudgetProgress
              label="Monthly Budget"
              used={budget.monthly_used_kg}
              limit={budget.monthly_budget_kg}
              percent={budget.monthly_percent}
              exceeded={budget.monthly_exceeded}
            />
          </div>
        </div>
      </div>

      {/* Charts Row 2: Weekly Bar + Category Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 eco-card p-6">
          <h2 className="text-base font-bold text-slate-900">Weekly Breakdown by Category</h2>
          <p className="text-xs text-slate-500 mb-4">Stacked daily emissions for the current week (Mon–Sun)</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekly_series} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} unit=" kg" />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d1fae5' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="transportation" name="Transportation" stackId="a" fill="#0284c7" radius={[0, 0, 0, 0]} />
                <Bar dataKey="food" name="Food" stackId="a" fill="#d97706" radius={[0, 0, 0, 0]} />
                <Bar dataKey="energy" name="Energy" stackId="a" fill="#16a34a" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 eco-card p-6">
          <h2 className="text-base font-bold text-slate-900">Category Share</h2>
          <p className="text-xs text-slate-500 mb-4">Proportion of emissions across your tracked categories</p>
          {pieHasValues ? (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.category_breakdown.filter((c) => c.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={58}
                    outerRadius={92}
                    paddingAngle={4}
                  >
                    {data.category_breakdown
                      .filter((c) => c.value > 0)
                      .map((entry, idx) => (
                        <Cell
                          key={entry.key}
                          fill={
                            entry.key === 'transportation'
                              ? PIE_COLORS[0]
                              : entry.key === 'food'
                              ? PIE_COLORS[1]
                              : PIE_COLORS[2]
                          }
                          stroke="none"
                        />
                      ))}
                  </Pie>
                  <Tooltip formatter={(val) => `${val} kg CO₂e`} contentStyle={{ borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-72 flex items-center justify-center text-sm text-slate-400">
              Log activities to visualize category shares.
            </div>
          )}
        </div>
      </div>

      {/* Monthly Trend Chart */}
      <div className="eco-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Monthly Emission Trend (Last 6 Months)</h2>
            <p className="text-xs text-slate-500">Long-term trajectory derived from your saved records</p>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-3">
            <span>API Verified: <strong className="text-emerald-700">{data.data_sources?.api_verified_count || 0}</strong></span>
            <span>Factor Est.: <strong className="text-slate-700">{data.data_sources?.estimated_count || 0}</strong></span>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.monthly_series} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="ecoArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} unit=" kg" />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #d1fae5' }} />
              <Area
                type="monotone"
                dataKey="total"
                name="Monthly Emissions (kg CO₂e)"
                stroke="#15803d"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#ecoArea)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row: Recent Activities + AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 eco-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
            <Link to="/track" className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
              Manage all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {data.recent_activities?.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {data.recent_activities.map((a) => (
                <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryBadge category={a.category} showLabel={false} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">
                        {a.activity_label}
                        {a.fuel_label && a.fuel_label !== 'Human-powered' ? ` · ${a.fuel_label}` : ''}
                      </p>
                      <p className="text-xs text-slate-500">
                        {a.activity_date} · {a.quantity} {a.unit}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <SourceBadge verified={a.source_verified} isDemo={a.is_demo} />
                    <span className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
                      {Number(a.co2_kg).toFixed(2)} <span className="text-xs font-medium text-slate-500">kg</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 py-8 text-center">No recent activities yet.</p>
          )}
        </div>

        <div className="lg:col-span-5 eco-card p-6 bg-gradient-to-br from-[#0f2e1c] to-[#134227] text-white border-none flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                {latest_recommendation?.source === 'groq_llm'
                  ? 'Groq AI Coach'
                  : 'Sustainability Coach'}
              </div>
            </div>
            {latest_recommendation?.recommendations?.length ? (
              <div className="space-y-3">
                {latest_recommendation.recommendations.slice(0, 2).map((rec, i) => (
                  <div key={i} className="rounded-xl bg-white/[0.08] border border-white/10 p-3.5 space-y-1">
                    <p className="text-sm font-bold text-white">{rec.title}</p>
                    <p className="text-xs text-emerald-100/80 line-clamp-2">{rec.description}</p>
                    {rec.estimated_savings_kg > 0 && (
                      <p className="text-[11px] font-semibold text-emerald-300">
                        Est. savings: ~{rec.estimated_savings_kg} kg CO₂e/week
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 space-y-2">
                <p className="text-base font-bold">Ready for personalized insights?</p>
                <p className="text-sm text-emerald-100/80">
                  Generate tailored recommendations analyzed directly from your transportation, food, and energy logs.
                </p>
              </div>
            )}
          </div>
          <Link
            to="/recommendations"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-sm py-2.5 px-4 transition-colors"
          >
            Open AI Recommendations
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <ActivityModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadDashboard}
        factors={factors}
      />
    </div>
  );
}
