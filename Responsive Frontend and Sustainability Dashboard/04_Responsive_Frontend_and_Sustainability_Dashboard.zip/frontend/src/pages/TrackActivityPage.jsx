import React, { useCallback, useEffect, useState } from 'react';
import { Car, Utensils, Zap, PlusCircle, Pencil, Trash2, Search } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import CategoryBadge from '../components/CategoryBadge';
import SourceBadge from '../components/SourceBadge';
import ActivityModal from '../components/ActivityModal';

export default function TrackActivityPage() {
  const toast = useToast();
  const [activities, setActivities] = useState([]);
  const [totalCo2, setTotalCo2] = useState(0);
  const [factors, setFactors] = useState(null);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [defaultCategory, setDefaultCategory] = useState('transportation');
  const [editing, setEditing] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [actRes, facRes] = await Promise.all([
        api.get('/api/activities', {
          params: {
            category: categoryFilter !== 'all' ? categoryFilter : undefined,
            search: search.trim() || undefined,
          },
        }),
        api.get('/api/emission-factors'),
      ]);
      setActivities(actRes.data.activities);
      setTotalCo2(actRes.data.total_co2_kg);
      setFactors(facRes.data.factors);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search, toast]);

  useEffect(() => {
    const timer = setTimeout(loadData, 150);
    return () => clearTimeout(timer);
  }, [loadData]);

  const openAdd = (cat) => {
    setEditing(null);
    setDefaultCategory(cat);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setDefaultCategory(item.category);
    setModalOpen(true);
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.activity_label}" (${item.co2_kg} kg CO₂e) from ${item.activity_date}?`)) {
      return;
    }
    try {
      await api.delete(`/api/activities/${item.id}`);
      toast.success('Activity deleted.');
      loadData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Track Daily Activities
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Add, edit, or delete transportation, food, and household energy records.
          </p>
        </div>
        <button onClick={() => openAdd('transportation')} className="eco-btn-primary">
          <PlusCircle className="w-4 h-4" />
          New Activity
        </button>
      </div>

      {/* Quick Category Launch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            id: 'transportation',
            title: 'Log Transportation',
            desc: 'Car, bike, bus, train, bicycle or walking with fuel types.',
            icon: Car,
            classes: 'bg-sky-50 text-sky-700 border-sky-200 hover:border-sky-400',
          },
          {
            id: 'food',
            title: 'Log Food Consumption',
            desc: 'Vegan, vegetarian, non-veg, red meat, seafood or dairy.',
            icon: Utensils,
            classes: 'bg-amber-50 text-amber-700 border-amber-200 hover:border-amber-400',
          },
          {
            id: 'energy',
            title: 'Log Household Energy',
            desc: 'Electricity (kWh), LPG, natural gas, heating oil or solar.',
            icon: Zap,
            classes: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-400',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              onClick={() => openAdd(card.id)}
              className={`text-left rounded-2xl border p-5 transition-all hover:shadow-md active:scale-[0.99] ${card.classes}`}
            >
              <div className="flex items-center justify-between mb-2">
                <Icon className="w-6 h-6" />
                <span className="text-xs font-bold uppercase tracking-wider opacity-75">+ Add</span>
              </div>
              <h3 className="font-bold text-slate-900">{card.title}</h3>
              <p className="text-xs text-slate-600 mt-1">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="eco-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['all', 'transportation', 'food', 'energy'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
                categoryFilter === cat
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search activities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="eco-input pl-9 py-2 text-xs"
            />
          </div>
          <div className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            Total: <span className="text-emerald-800 font-extrabold">{totalCo2.toFixed(2)} kg</span>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="eco-card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading activities..." />
        ) : activities.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching activity records"
              description="Click any quick-log button above to calculate and save your first carbon footprint entry."
              action={
                <button onClick={() => openAdd('transportation')} className="eco-btn-primary">
                  <PlusCircle className="w-4 h-4" />
                  Log First Activity
                </button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
                <tr>
                  <th className="px-5 py-3.5 text-left">Date</th>
                  <th className="px-5 py-3.5 text-left">Category</th>
                  <th className="px-5 py-3.5 text-left">Activity</th>
                  <th className="px-5 py-3.5 text-left">Quantity</th>
                  <th className="px-5 py-3.5 text-left">Factor</th>
                  <th className="px-5 py-3.5 text-left">Source</th>
                  <th className="px-5 py-3.5 text-right">CO₂e (kg)</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activities.map((a) => (
                  <tr key={a.id} className="hover:bg-emerald-50/30 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-700 whitespace-nowrap">{a.activity_date}</td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <CategoryBadge category={a.category} />
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {a.activity_label}
                        {a.fuel_label && a.fuel_label !== 'Human-powered' ? ` (${a.fuel_label})` : ''}
                      </p>
                      {a.notes && <p className="text-xs text-slate-500 truncate max-w-xs">{a.notes}</p>}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-slate-700">
                      {a.quantity} {a.unit}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-500">
                      {a.emission_factor} kg/{a.unit}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <SourceBadge verified={a.source_verified} isDemo={a.is_demo} />
                    </td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 whitespace-nowrap">
                      {Number(a.co2_kg).toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => openEdit(a)}
                          className="p-2 rounded-lg text-slate-500 hover:bg-emerald-100 hover:text-emerald-800 transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(a)}
                          className="p-2 rounded-lg text-slate-500 hover:bg-rose-100 hover:text-rose-700 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ActivityModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={loadData}
        factors={factors}
        editingActivity={editing}
        defaultCategory={defaultCategory}
      />
    </div>
  );
}
