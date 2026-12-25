import React, { useCallback, useEffect, useState } from 'react';
import {
  Flame,
  Trophy,
  Footprints,
  Sprout,
  ShieldCheck,
  Bike,
  Leaf,
  Layers,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';

const ICON_MAP = {
  Footprints,
  Sprout,
  Flame,
  ShieldCheck,
  Trophy,
  Bike,
  Leaf,
  Layers,
};

export default function AchievementsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAchievements = useCallback(async () => {
    try {
      const { data: res } = await api.get('/api/achievements');
      setData(res);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAchievements();
  }, [loadAchievements]);

  if (loading) return <LoadingSpinner label="Evaluating your achievements and streaks..." />;
  if (!data) return null;

  const { streaks, badges, unlocked_count, total_badges, weekly_reduction_percent } = data;
  const weeklyGoal = streaks.weekly_goal || { logged_days: 0, target_days: 5, progress_percent: 0, completed: false };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Achievements &amp; Streaks
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Every badge and streak below is calculated strictly from your real logged sustainability actions.
        </p>
      </div>

      {/* Hero Streak Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="eco-card p-6 bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-none space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-100">Current Streak</p>
            <Flame className="w-6 h-6 text-amber-300" />
          </div>
          <p className="text-4xl font-extrabold">
            {streaks.current_streak} <span className="text-base font-semibold text-emerald-100">days</span>
          </p>
          <p className="text-xs text-emerald-100/90">
            Longest streak: <strong>{streaks.longest_streak} days</strong> ·{' '}
            {streaks.active_today ? 'Logged today!' : 'Log today to extend your streak'}
          </p>
        </div>

        <div className="eco-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Weekly Logging Goal</p>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${weeklyGoal.completed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
              {weeklyGoal.logged_days}/{weeklyGoal.target_days} days
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
              style={{ width: `${weeklyGoal.progress_percent}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">
            {weeklyGoal.completed
              ? 'Weekly goal achieved! Keep logging to beat your record.'
              : `${Math.max(weeklyGoal.target_days - weeklyGoal.logged_days, 0)} more active days to hit your weekly target.`}
          </p>
        </div>

        <div className="eco-card p-6 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Badges Earned</p>
            <Trophy className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-4xl font-extrabold text-slate-900">
            {unlocked_count}
            <span className="text-lg font-semibold text-slate-400"> / {total_badges}</span>
          </p>
          <p className="text-xs text-slate-500">
            {streaks.days_within_budget} days within budget · Weekly reduction: {weekly_reduction_percent}%
          </p>
        </div>
      </div>

      {/* Badge Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {badges.map((b) => {
          const Icon = ICON_MAP[b.icon] || Trophy;
          return (
            <div
              key={b.id}
              className={`eco-card p-5 flex flex-col justify-between gap-4 transition-all ${
                b.unlocked
                  ? 'border-emerald-300 bg-gradient-to-b from-emerald-50/60 to-white ring-1 ring-emerald-200/70'
                  : 'opacity-80 bg-slate-50/50'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      b.unlocked
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  {b.unlocked ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3" /> Earned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200/80 text-slate-600">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{b.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{b.description}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>Progress</span>
                  <span>
                    {b.progress} / {b.target}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      b.unlocked ? 'bg-emerald-600' : 'bg-slate-400'
                    }`}
                    style={{ width: `${b.progress_percent}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
