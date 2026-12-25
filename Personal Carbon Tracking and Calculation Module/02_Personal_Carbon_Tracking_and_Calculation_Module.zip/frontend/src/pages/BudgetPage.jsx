import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { Target, Save, AlertTriangle, CheckCircle2, Bell } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import BudgetProgress from '../components/BudgetProgress';

export default function BudgetPage() {
  const toast = useToast();
  const [budget, setBudget] = useState(null);
  const [form, setForm] = useState({
    daily_budget_kg: 12,
    monthly_budget_kg: 360,
    weekly_goal_days: 5,
    alerts_enabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadBudget = useCallback(async () => {
    try {
      const { data } = await api.get('/api/budget');
      setBudget(data.budget);
      setForm({
        daily_budget_kg: data.budget.daily_budget_kg,
        monthly_budget_kg: data.budget.monthly_budget_kg,
        weekly_goal_days: data.budget.weekly_goal_days,
        alerts_enabled: data.budget.alerts_enabled,
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBudget();
  }, [loadBudget]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/budget', {
        daily_budget_kg: Number(form.daily_budget_kg),
        monthly_budget_kg: Number(form.monthly_budget_kg),
        weekly_goal_days: Number(form.weekly_goal_days),
        alerts_enabled: Boolean(form.alerts_enabled),
      });
      setBudget(data.budget);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading carbon budget..." />;
  if (!budget) return null;

  const chartData = [
    { name: 'Daily Used', value: budget.daily_used_kg, fill: budget.daily_exceeded ? '#e11d48' : '#16a34a' },
    { name: 'Daily Limit', value: budget.daily_budget_kg, fill: '#94a3b8' },
  ];

  const presets = [
    { label: 'Ambitious (8 kg/day)', daily: 8, monthly: 240 },
    { label: 'Balanced (12 kg/day)', daily: 12, monthly: 360 },
    { label: 'Gradual (18 kg/day)', daily: 18, monthly: 540 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Personal Carbon Budget
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Set daily and monthly CO₂e limits, monitor remaining allowance, and configure overrun alerts.
        </p>
      </div>

      {/* Active Alerts */}
      {budget.alerts?.length > 0 ? (
        <div className="space-y-2">
          {budget.alerts.map((a, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-3 p-4 rounded-2xl border text-sm font-medium ${
                a.level === 'danger'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{a.message}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>You are currently well within your carbon budget allowance. Great work!</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Progress Panel */}
        <div className="lg:col-span-7 eco-card p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Live Consumption vs Budget</h2>
              <p className="text-xs text-slate-500">Calculated strictly from your logged activities</p>
            </div>
          </div>

          <div className="space-y-6">
            <BudgetProgress
              label="Daily Carbon Allowance"
              used={budget.daily_used_kg}
              limit={budget.daily_budget_kg}
              percent={budget.daily_percent}
              exceeded={budget.daily_exceeded}
            />
            <BudgetProgress
              label="Monthly Carbon Allowance"
              used={budget.monthly_used_kg}
              limit={budget.monthly_budget_kg}
              percent={budget.monthly_percent}
              exceeded={budget.monthly_exceeded}
            />
          </div>

          <div className="pt-4 border-t border-slate-100 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" unit=" kg" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} width={90} />
                <Tooltip formatter={(val) => `${val} kg CO₂e`} contentStyle={{ borderRadius: 12 }} />
                <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={28}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Settings Form */}
        <form onSubmit={handleSave} className="lg:col-span-5 eco-card p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Configure Targets</h2>
            <p className="text-xs text-slate-500 mt-0.5">Choose a preset or enter custom kg CO₂e limits.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setForm((f) => ({ ...f, daily_budget_kg: p.daily, monthly_budget_kg: p.monthly }))}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div>
            <label className="eco-label">Daily Carbon Budget (kg CO₂e)</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="1000"
              value={form.daily_budget_kg}
              onChange={(e) => setForm((f) => ({ ...f, daily_budget_kg: e.target.value }))}
              className="eco-input"
              required
            />
          </div>

          <div>
            <label className="eco-label">Monthly Carbon Budget (kg CO₂e)</label>
            <input
              type="number"
              step="1"
              min="1"
              max="30000"
              value={form.monthly_budget_kg}
              onChange={(e) => setForm((f) => ({ ...f, monthly_budget_kg: e.target.value }))}
              className="eco-input"
              required
            />
          </div>

          <div>
            <label className="eco-label">Weekly Tracking Goal (Days per Week)</label>
            <input
              type="number"
              min="1"
              max="7"
              value={form.weekly_goal_days}
              onChange={(e) => setForm((f) => ({ ...f, weekly_goal_days: e.target.value }))}
              className="eco-input"
              required
            />
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-emerald-700" />
              <div>
                <p className="text-sm font-semibold text-slate-800">Budget Overrun Alerts</p>
                <p className="text-xs text-slate-500">Warn at 80% usage and when exceeded</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.alerts_enabled}
              onChange={(e) => setForm((f) => ({ ...f, alerts_enabled: e.target.checked }))}
              className="w-4 h-4 accent-emerald-600"
            />
          </label>

          <button type="submit" disabled={saving} className="eco-btn-primary w-full py-3">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Carbon Budget'}
          </button>
        </form>
      </div>
    </div>
  );
}
