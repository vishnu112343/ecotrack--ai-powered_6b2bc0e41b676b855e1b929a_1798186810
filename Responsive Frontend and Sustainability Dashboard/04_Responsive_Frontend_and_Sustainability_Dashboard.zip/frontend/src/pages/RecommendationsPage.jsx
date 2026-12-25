import React, { useCallback, useEffect, useState } from 'react';
import { Sparkles, RefreshCw, Info, CheckCircle2, Clock, Cpu, Leaf } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import LoadingSpinner from '../components/LoadingSpinner';
import CategoryBadge from '../components/CategoryBadge';
import EmptyState from '../components/EmptyState';

const IMPACT_STYLES = {
  high: 'bg-rose-50 text-rose-700 border-rose-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function RecommendationsPage() {
  const toast = useToast();
  const [aiConfigured, setAiConfigured] = useState(false);
  const [latest, setLatest] = useState(null);
  const [history, setHistory] = useState([]);
  const [focus, setFocus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadRecommendations = useCallback(async () => {
    try {
      const { data } = await api.get('/api/recommendations');
      setAiConfigured(data.ai_configured);
      setLatest(data.latest);
      setHistory(data.history || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post('/api/recommendations/generate', { focus });
      setLatest(data.result);
      setAiConfigured(data.ai_configured);
      setHistory((prev) => [data.result, ...prev.slice(0, 9)]);
      if (data.result.source === 'groq_llm') {
        toast.success('Personalized AI recommendations generated via Groq!');
      } else {
        toast.info('Generated rule-based suggestions (Groq API key not configured).');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading AI sustainability insights..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            AI Sustainability Recommendations
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Personalized guidance analyzing your actual transportation, food, energy data, and budget.
          </p>
        </div>
      </div>

      {/* Integration Notice */}
      {!aiConfigured ? (
        <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Groq API Not Configured (Rule-Based Fallback Active)</p>
            <p className="text-xs text-amber-800/90 leading-relaxed">
              To enable live LLM-powered recommendations, add your <code>GROQ_API_KEY</code> to{' '}
              <code>EcoTrack/backend/.env</code> and restart the Flask backend. Meanwhile, clicking generate below
              produces transparent rule-based advice derived directly from your logged activities — never hardcoded fake AI output.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
          <Cpu className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>
            <strong>Groq AI Connected:</strong> Recommendations are generated live by an LLM using your real carbon footprint profile.
          </span>
        </div>
      )}

      {/* Generator Control Card */}
      <div className="eco-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#0f2e1c] to-[#174a2d] text-white border-none">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Focus Area</p>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Full Footprint' },
              { id: 'transportation', label: 'Transportation' },
              { id: 'food', label: 'Food Habits' },
              { id: 'energy', label: 'Household Energy' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setFocus(opt.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  focus === opt.id
                    ? 'bg-emerald-400 text-emerald-950'
                    : 'bg-white/10 text-emerald-50 hover:bg-white/20'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold text-sm px-6 py-3 shadow-lg transition-all disabled:opacity-60 shrink-0"
        >
          {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {generating ? 'Analyzing Footprint...' : 'Generate Recommendations'}
        </button>
      </div>

      {/* Latest Recommendations */}
      {latest?.recommendations?.length ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              {latest.source === 'groq_llm' ? (
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Generated by Groq LLM ({latest.model})
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                  Rule-Based Fallback (Data-Driven)
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {new Date(latest.generated_at).toLocaleString()}
            </span>
          </div>

          {latest.notice && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-2.5 rounded-xl">
              {latest.notice}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {latest.recommendations.map((rec, idx) => (
              <div key={idx} className="eco-card-hover p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  {rec.category !== 'general' ? (
                    <CategoryBadge category={rec.category} />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border bg-teal-50 text-teal-700 border-teal-200">
                      <Leaf className="w-3.5 h-3.5" /> General
                    </span>
                  )}
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                      IMPACT_STYLES[rec.impact_level] || IMPACT_STYLES.medium
                    }`}
                  >
                    {rec.impact_level} impact
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">{rec.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{rec.description}</p>
                </div>

                {rec.action_steps?.length > 0 && (
                  <ul className="space-y-2 pt-3 border-t border-slate-100">
                    {rec.action_steps.map((step, sIdx) => (
                      <li key={sIdx} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {rec.estimated_savings_kg > 0 && (
                  <div className="pt-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">
                      Potential savings: ~{rec.estimated_savings_kg} kg CO₂e / week
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="No recommendations generated yet"
          description="Click 'Generate Recommendations' above to analyze your logged transportation, food, and household energy habits."
          action={
            <button onClick={handleGenerate} disabled={generating} className="eco-btn-primary">
              <Sparkles className="w-4 h-4" />
              Analyze My Footprint Now
            </button>
          }
        />
      )}

      {/* Past Generation History */}
      {history.length > 1 && (
        <div className="eco-card p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Previous Analyses</h2>
          <div className="divide-y divide-slate-100">
            {history.slice(1).map((item) => (
              <button
                key={item.id}
                onClick={() => setLatest(item)}
                className="w-full py-3 flex items-center justify-between text-left hover:bg-emerald-50/40 px-2 rounded-xl transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {item.focus === 'all' ? 'Full Footprint Analysis' : `${item.focus.charAt(0).toUpperCase() + item.focus.slice(1)} Focus`}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.recommendations?.length || 0} tips · {item.source === 'groq_llm' ? 'Groq LLM' : 'Rule-based fallback'}
                  </p>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(item.generated_at).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
