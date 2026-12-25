import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Save, LogOut, Database, Cpu, Cloud, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

export default function ProfilePage() {
  const { user, setUser, logout, integrations, fetchHealth } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    location: '',
    bio: '',
    household_size: 1,
    diet_goal: 'balanced',
    commute_goal: 'low_carbon',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      location: user.location || '',
      bio: user.bio || '',
      household_size: user.household_size || 1,
      diet_goal: user.preferences?.diet_goal || 'balanced',
      commute_goal: user.preferences?.commute_goal || 'low_carbon',
    });
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/auth/profile', {
        name: form.name.trim(),
        location: form.location.trim(),
        bio: form.bio.trim(),
        household_size: Number(form.household_size),
        preferences: {
          diet_goal: form.diet_goal,
          commute_goal: form.commute_goal,
          unit_system: 'metric',
        },
      });
      setUser(data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetData = async () => {
    if (!window.confirm('Clear all your logged activities, recommendations, and streaks? This cannot be undone.')) {
      return;
    }
    try {
      const { data } = await api.delete('/api/demo/reset-all');
      toast.info(data.message);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const StatusRow = ({ icon: Icon, title, ok, detail }) => (
    <div className="flex items-start justify-between gap-3 py-3 border-b border-slate-100 last:border-0">
      <div className="flex items-start gap-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${ok ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <p className="text-sm font-bold text-slate-900">{title}</p>
          <p className="text-xs text-slate-500 mt-0.5">{detail}</p>
        </div>
      </div>
      {ok ? (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
          <CheckCircle2 className="w-3 h-3" /> Live
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
          <AlertCircle className="w-3 h-3" /> Fallback
        </span>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Profile &amp; Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your personal details, sustainability preferences, and inspect system integrations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 eco-card p-6 space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">{user?.name}</h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="eco-label">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="eco-input"
              />
            </div>
            <div>
              <label className="eco-label">Email Address</label>
              <input type="email" value={user?.email || ''} disabled className="eco-input bg-slate-50 text-slate-500" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="eco-label">City / Region</label>
              <input
                type="text"
                placeholder="e.g. Bengaluru, London, Austin"
                value={form.location}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="eco-input"
              />
            </div>
            <div>
              <label className="eco-label">Household Size</label>
              <input
                type="number"
                min="1"
                max="20"
                value={form.household_size}
                onChange={(e) => setForm((f) => ({ ...f, household_size: e.target.value }))}
                className="eco-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="eco-label">Dietary Preference</label>
              <select
                value={form.diet_goal}
                onChange={(e) => setForm((f) => ({ ...f, diet_goal: e.target.value }))}
                className="eco-input"
              >
                <option value="balanced">Balanced</option>
                <option value="flexitarian">Flexitarian (Less Meat)</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan / Plant-Based</option>
              </select>
            </div>
            <div>
              <label className="eco-label">Commute Goal</label>
              <select
                value={form.commute_goal}
                onChange={(e) => setForm((f) => ({ ...f, commute_goal: e.target.value }))}
                className="eco-input"
              >
                <option value="low_carbon">Low-Carbon Transit</option>
                <option value="active">Cycling &amp; Walking</option>
                <option value="electric">EV / Hybrid Transition</option>
                <option value="remote">Remote / Fewer Trips</option>
              </select>
            </div>
          </div>

          <div>
            <label className="eco-label">Sustainability Bio / Note</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Share your personal climate goal..."
              className="eco-input resize-none"
              maxLength={240}
            />
          </div>

          <button type="submit" disabled={saving} className="eco-btn-primary">
            <Save className="w-4 h-4" />
            {saving ? 'Saving Profile...' : 'Save Changes'}
          </button>
        </form>

        {/* System Status & Account Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="eco-card p-6 space-y-2">
            <h2 className="text-base font-bold text-slate-900 mb-2">Backend Integrations</h2>
            <StatusRow
              icon={Database}
              title="Firebase Auth & Firestore"
              ok={Boolean(integrations?.firebase?.configured)}
              detail={
                integrations?.firebase?.configured
                  ? 'Connected to live Firebase project.'
                  : integrations?.firebase?.notice || 'Using local JSON dev persistence.'
              }
            />
            <StatusRow
              icon={Cpu}
              title="Groq LLM Recommendations"
              ok={Boolean(integrations?.groq_ai?.configured)}
              detail={
                integrations?.groq_ai?.configured
                  ? `Active model: ${integrations.groq_ai.model}`
                  : integrations?.groq_ai?.notice || 'GROQ_API_KEY not set. Using rule-based fallback.'
              }
            />
            <StatusRow
              icon={Cloud}
              title="Carbon Interface API"
              ok={Boolean(integrations?.carbon_interface?.configured)}
              detail={
                integrations?.carbon_interface?.configured
                  ? `Live API (${integrations.carbon_interface.country.toUpperCase()} grid)`
                  : integrations?.carbon_interface?.notice || 'Using DEFRA/EPA/IPCC emission factors.'
              }
            />
          </div>

          <div className="eco-card p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900">Account Actions</h2>
            <button
              onClick={handleResetData}
              className="w-full eco-btn-secondary text-rose-700 border-rose-200 hover:bg-rose-50 hover:text-rose-800"
            >
              <Trash2 className="w-4 h-4" />
              Clear All My Activity Data
            </button>
            <button onClick={handleLogout} className="w-full eco-btn-secondary">
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
