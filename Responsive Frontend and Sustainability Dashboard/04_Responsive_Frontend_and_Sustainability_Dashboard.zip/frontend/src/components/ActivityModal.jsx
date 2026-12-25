import React, { useEffect, useState } from 'react';
import { Car, Utensils, Zap, X, Calculator, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';

const CATEGORY_TABS = [
  { id: 'transportation', label: 'Transportation', icon: Car, color: 'text-sky-700 bg-sky-50 border-sky-200' },
  { id: 'food', label: 'Food', icon: Utensils, color: 'text-amber-700 bg-amber-50 border-amber-200' },
  { id: 'energy', label: 'Household Energy', icon: Zap, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
];

export default function ActivityModal({ open, onClose, onSaved, factors, editingActivity, defaultCategory = 'transportation' }) {
  const toast = useToast();
  const [category, setCategory] = useState(defaultCategory);
  const [activityType, setActivityType] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [quantity, setQuantity] = useState('');
  const [activityDate, setActivityDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !factors) return;
    if (editingActivity) {
      setCategory(editingActivity.category);
      setActivityType(editingActivity.activity_type);
      setFuelType(editingActivity.fuel_type || '');
      setQuantity(String(editingActivity.quantity));
      setActivityDate(editingActivity.activity_date);
      setNotes(editingActivity.notes || '');
    } else {
      const cat = defaultCategory || 'transportation';
      setCategory(cat);
      const firstType = Object.keys(factors[cat] || {})[0] || '';
      setActivityType(firstType);
      const firstMeta = factors[cat]?.[firstType];
      setFuelType(firstMeta?.default_fuel || '');
      setQuantity('');
      setActivityDate(new Date().toISOString().slice(0, 10));
      setNotes('');
      setPreview(null);
    }
  }, [open, editingActivity, defaultCategory, factors]);

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    const firstType = Object.keys(factors?.[nextCat] || {})[0] || '';
    setActivityType(firstType);
    setFuelType(factors?.[nextCat]?.[firstType]?.default_fuel || '');
    setPreview(null);
  };

  const handleTypeChange = (nextType) => {
    setActivityType(nextType);
    setFuelType(factors?.[category]?.[nextType]?.default_fuel || '');
  };

  // Live emission preview using predefined factors locally
  useEffect(() => {
    if (!factors || !category || !activityType) return;
    const num = parseFloat(quantity);
    if (!Number.isFinite(num) || num <= 0) {
      setPreview(null);
      return;
    }
    const meta = factors[category]?.[activityType];
    if (!meta) return;
    let factor = meta.factor ?? 0;
    if (category === 'transportation') {
      const f = fuelType || meta.default_fuel;
      factor = meta.fuels?.[f]?.factor ?? 0;
    }
    setPreview({
      co2: (num * factor).toFixed(2),
      factor,
      unit: meta.unit,
      source: meta.source_ref,
    });
  }, [factors, category, activityType, fuelType, quantity]);

  if (!open || !factors) return null;

  const typeEntries = Object.entries(factors[category] || {});
  const activeMeta = factors[category]?.[activityType];
  const fuelEntries = category === 'transportation' && activeMeta?.fuels ? Object.entries(activeMeta.fuels) : [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const num = parseFloat(quantity);
    if (!Number.isFinite(num) || num <= 0) {
      toast.error('Please enter a valid positive quantity.');
      return;
    }

    setSaving(true);
    const payload = {
      category,
      activity_type: activityType,
      fuel_type: category === 'transportation' ? fuelType || activeMeta?.default_fuel : undefined,
      quantity: num,
      activity_date: activityDate,
      notes: notes.trim(),
    };

    try {
      if (editingActivity) {
        const { data } = await api.put(`/api/activities/${editingActivity.id}`, payload);
        toast.success(`Updated! ${data.activity.co2_kg} kg CO₂e calculated.`);
      } else {
        const { data } = await api.post('/api/activities', payload);
        toast.success(`Logged! +${data.activity.co2_kg} kg CO₂e recorded.`);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-emerald-900/10 w-full max-w-lg max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingActivity ? 'Edit Activity Record' : 'Log Daily Activity'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              CO₂e = Activity Data × Emission Factor (API verified when configured)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Category Selector */}
          <div>
            <label className="eco-label">Category</label>
            <div className="grid grid-cols-3 gap-2">
              {CATEGORY_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleCategoryChange(tab.id)}
                    className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-semibold transition-all ${
                      active
                        ? `${tab.color} ring-2 ring-emerald-500/20 shadow-sm`
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Activity Type */}
          <div>
            <label className="eco-label">Activity Type</label>
            <select
              value={activityType}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="eco-input"
              required
            >
              {typeEntries.map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>

          {/* Fuel Type (transport only) */}
          {fuelEntries.length > 1 && (
            <div>
              <label className="eco-label">Fuel / Power Type</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
                className="eco-input"
              >
                {fuelEntries.map(([key, fmeta]) => (
                  <option key={key} value={key}>
                    {fmeta.label} ({fmeta.factor} kg CO₂e/km)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Quantity + Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="eco-label">
                Quantity ({activeMeta?.unit || 'unit'})
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                placeholder={activeMeta?.unit === 'km' ? 'e.g. 12.5' : 'e.g. 2'}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="eco-input"
                required
              />
            </div>
            <div>
              <label className="eco-label">Date</label>
              <input
                type="date"
                value={activityDate}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setActivityDate(e.target.value)}
                className="eco-input"
                required
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="eco-label">Notes (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Morning office commute, dinner with friends..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={200}
              className="eco-input"
            />
          </div>

          {/* Live CO2 Preview */}
          {preview && (
            <div className="rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 uppercase tracking-wide">
                  <Calculator className="w-3.5 h-3.5" />
                  Live Estimate
                </div>
                <p className="text-[11px] text-emerald-700/80">
                  {quantity} {preview.unit} × {preview.factor} kg CO₂e/{preview.unit}
                </p>
                <p className="text-[10px] text-slate-500">{preview.source}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-2xl font-extrabold text-emerald-800">{preview.co2}</p>
                <p className="text-[11px] font-semibold text-emerald-700">kg CO₂e</p>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="eco-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="eco-btn-primary">
              <Sparkles className="w-4 h-4" />
              {saving ? 'Calculating...' : editingActivity ? 'Save Changes' : 'Log Activity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
