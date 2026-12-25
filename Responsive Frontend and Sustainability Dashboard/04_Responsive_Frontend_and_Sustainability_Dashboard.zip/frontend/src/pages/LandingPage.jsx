import React from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  Car,
  Utensils,
  Zap,
  Sparkles,
  BarChart3,
  Trophy,
  Target,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

export default function LandingPage() {
  const features = [
    {
      icon: Car,
      title: 'Transportation Tracking',
      desc: 'Log car, motorbike, bus, train, bicycle, and walking trips with fuel-specific emission factors.',
      accent: 'bg-sky-50 text-sky-700',
    },
    {
      icon: Utensils,
      title: 'Food Footprint',
      desc: 'Track vegan, vegetarian, non-vegetarian, seafood, and dairy consumption in kg CO₂e.',
      accent: 'bg-amber-50 text-amber-700',
    },
    {
      icon: Zap,
      title: 'Household Energy',
      desc: 'Monitor electricity (kWh), LPG, natural gas, and renewable energy with API-verified estimates.',
      accent: 'bg-emerald-50 text-emerald-700',
    },
    {
      icon: Sparkles,
      title: 'Groq AI Coach',
      desc: 'Receive personalized sustainability advice powered by Llama LLMs analyzing your real activity history.',
      accent: 'bg-teal-50 text-teal-700',
    },
    {
      icon: Target,
      title: 'Carbon Budgets',
      desc: 'Set daily and monthly limits with real-time progress indicators and overrun alerts.',
      accent: 'bg-rose-50 text-rose-700',
    },
    {
      icon: Trophy,
      title: 'Streaks & Badges',
      desc: 'Stay motivated with daily logging streaks, weekly goals, and earned achievement badges.',
      accent: 'bg-indigo-50 text-indigo-700',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f0f9f3] via-white to-[#f5f8f5]">
      {/* Header */}
      <header className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-600/20">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-slate-900">EcoTrack</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm font-semibold text-slate-700 hover:text-emerald-700 px-3 py-2">
            Sign In
          </Link>
          <Link to="/register" className="eco-btn-primary text-sm">
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-800 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              Generative AI Sustainability Platform
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.08]">
              Measure, Understand &amp;{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600">
                Shrink Your Carbon Footprint
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              EcoTrack combines scientific CO₂e emission calculations, Carbon Interface API estimates,
              interactive analytics, personal carbon budgets, and Groq-powered LLM recommendations to turn
              everyday habits into measurable climate action.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link to="/register" className="eco-btn-primary px-6 py-3 text-base shadow-lg shadow-emerald-600/20">
                Start Tracking Free
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="eco-btn-secondary px-6 py-3 text-base">
                Sign In to Dashboard
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Firebase Auth &amp; Firestore
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Real-Time Recharts Analytics
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                Groq LLM Recommendations
              </span>
            </div>
          </div>

          {/* Visual Preview Card */}
          <div className="lg:col-span-5">
            <div className="eco-card p-6 bg-white/90 backdrop-blur border-emerald-200/60 shadow-2xl shadow-emerald-950/10 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    CO₂e Calculation Formula
                  </p>
                  <p className="text-base font-bold text-slate-900 mt-0.5">
                    Transparent &amp; Unit-Verified
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
              </div>

              <div className="rounded-2xl bg-[#0f2e1c] text-emerald-50 p-5 space-y-2">
                <p className="text-xs uppercase tracking-widest text-emerald-300 font-bold">Core Engine</p>
                <p className="text-lg font-bold tracking-tight">
                  CO₂e = Activity Data × Emission Factor
                </p>
                <p className="text-xs text-emerald-200/80">
                  Backed by Carbon Interface API with curated DEFRA, EPA &amp; IPCC fallback factors.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Petrol Car', value: '0.171', unit: 'kg/km', color: 'text-sky-700 bg-sky-50' },
                  { label: 'Vegan Meal', value: '0.70', unit: 'kg/meal', color: 'text-amber-700 bg-amber-50' },
                  { label: 'Electricity', value: '0.475', unit: 'kg/kWh', color: 'text-emerald-700 bg-emerald-50' },
                ].map((item) => (
                  <div key={item.label} className={`rounded-xl p-3 ${item.color}`}>
                    <p className="text-[11px] font-semibold opacity-80">{item.label}</p>
                    <p className="text-lg font-extrabold mt-0.5">{item.value}</p>
                    <p className="text-[10px] font-medium opacity-75">{item.unit}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Everything you need for sustainable living
          </h2>
          <p className="text-slate-600 mt-2">
            Built with React, Tailwind CSS, Recharts, Flask REST APIs, Firebase Firestore, Carbon Interface API, and Groq LLMs.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc, accent }) => (
            <div key={title} className="eco-card-hover p-6 space-y-3">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${accent}`}>
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">{title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-emerald-900/10 py-6 text-center text-xs text-slate-500">
        EcoTrack — AI-Powered Personal Carbon Footprint Monitoring &amp; Sustainability Recommendation System
      </footer>
    </div>
  );
}
