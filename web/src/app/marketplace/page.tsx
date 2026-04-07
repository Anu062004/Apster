'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Search, Filter, ArrowLeft, ExternalLink, Zap } from 'lucide-react';

const CATEGORIES = ['All', 'Data', 'Finance', 'AI', 'Geo', 'Utilities'];

const APIS = [
  { 
    id: 'weather',
    name: 'Weather API', 
    price: 0.001, 
    icon: '🌤️', 
    category: 'Data',
    desc: 'Get current weather data for any city worldwide. Temperature, humidity, conditions, wind speed.',
    calls: '2.4M',
    provider: 'OpenWeatherMap'
  },
  { 
    id: 'news',
    name: 'News API', 
    price: 0.002, 
    icon: '📰', 
    category: 'Data',
    desc: 'Fetch latest news headlines by topic or category. Global coverage from 50K+ sources.',
    calls: '1.8M',
    provider: 'NewsAPI'
  },
  { 
    id: 'ai',
    name: 'AI Inference', 
    price: 0.005, 
    icon: '🤖', 
    category: 'AI',
    desc: 'Run AI inference queries. GPT-4, Claude, Gemini. Text generation, analysis, code.',
    calls: '890K',
    provider: 'Multi-Provider'
  },
  { 
    id: 'currency',
    name: 'Currency Exchange', 
    price: 0.001, 
    icon: '💱', 
    category: 'Finance',
    desc: 'Live exchange rates for 170+ currencies. Convert amounts in real-time.',
    calls: '3.1M',
    provider: 'ExchangeRate'
  },
  { 
    id: 'geolocation',
    name: 'Geolocation', 
    price: 0.001, 
    icon: '📍', 
    category: 'Geo',
    desc: 'Convert IP addresses to location data. City, country, timezone, ISP.',
    calls: '1.2M',
    provider: 'IPInfo'
  },
  { 
    id: 'air-quality',
    name: 'Air Quality', 
    price: 0.001, 
    icon: '🌬️', 
    category: 'Data',
    desc: 'Real-time air quality index. PM2.5, PM10, O3, NO2 readings worldwide.',
    calls: '670K',
    provider: 'AirVisual'
  },
  { 
    id: 'translation',
    name: 'Translation', 
    price: 0.002, 
    icon: '🌐', 
    category: 'AI',
    desc: 'Translate text between 100+ languages. Auto-detect source language.',
    calls: '540K',
    provider: 'DeepL'
  },
  { 
    id: 'sentiment',
    name: 'Sentiment Analysis', 
    price: 0.003, 
    icon: '😊', 
    category: 'AI',
    desc: 'Analyze text sentiment. Positive, negative, neutral with confidence scores.',
    calls: '320K',
    provider: 'AgentMarket'
  },
];

export default function MarketplacePage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const filteredApis = APIS.filter(api => {
    const matchesSearch = api.name.toLowerCase().includes(search.toLowerCase()) ||
                          api.desc.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'All' || api.category === category;
    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 bg-[#0a0a0a]/80 backdrop-blur-lg border-b border-[#27272a]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">⚡</span>
            <span className="font-bold text-xl">AgentMarket</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/marketplace" className="text-white font-medium">Marketplace</Link>
            <Link href="/docs" className="text-gray-400 hover:text-white transition">Docs</Link>
            <Link href="/demo" className="text-gray-400 hover:text-white transition">Live Demo</Link>
          </nav>
          <Link href="/demo" className="btn-primary text-sm">
            Try Demo
          </Link>
        </div>
      </header>

      <div className="pt-24 pb-20 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Back Link */}
          <Link href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          {/* Title */}
          <div className="mb-10">
            <h1 className="text-4xl font-bold mb-3">API Marketplace</h1>
            <p className="text-gray-400">Pay-per-call APIs for AI agents. No subscriptions, no API keys.</p>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search APIs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-[#1f2937] border border-[#27272a] rounded-lg focus:outline-none focus:border-[#6366f1]"
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
              <Filter className="w-5 h-5 text-gray-400 hidden md:block" />
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition ${
                    category === cat 
                      ? 'bg-[#6366f1] text-white' 
                      : 'bg-[#1f2937] text-gray-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            {[
              { label: 'Total APIs', value: '8' },
              { label: 'Total Calls', value: '10.9M' },
              { label: 'Avg Price', value: '$0.002' },
              { label: 'Providers', value: '6' },
            ].map(stat => (
              <div key={stat.label} className="card p-4 text-center">
                <div className="text-2xl font-bold text-[#6366f1]">{stat.value}</div>
                <div className="text-sm text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* API Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredApis.map((api) => (
              <div key={api.id} className="card p-6 hover:border-[#6366f1] transition group">
                <div className="flex items-start justify-between mb-4">
                  <span className="text-4xl">{api.icon}</span>
                  <span className="text-green-400 font-mono font-semibold">${api.price.toFixed(3)}</span>
                </div>
                
                <h3 className="text-xl font-semibold mb-2">{api.name}</h3>
                <p className="text-sm text-gray-400 mb-4 line-clamp-2">{api.desc}</p>
                
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                  <span>{api.calls} calls</span>
                  <span>•</span>
                  <span>{api.provider}</span>
                </div>

                <div className="flex gap-2">
                  <Link 
                    href={`/demo?api=${api.id}`}
                    className="flex-1 flex items-center justify-center gap-2 py-2 px-4 bg-[#6366f1] rounded-lg text-sm font-medium hover:bg-[#818cf8] transition"
                  >
                    <Zap className="w-4 h-4" />
                    Try Now
                  </Link>
                  <button className="p-2 bg-[#1f2937] rounded-lg hover:bg-[#374151] transition">
                    <ExternalLink className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredApis.length === 0 && (
            <div className="text-center py-20">
              <p className="text-gray-400">No APIs found matching your search.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
