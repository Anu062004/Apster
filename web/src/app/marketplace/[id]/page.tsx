'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Zap, Code, Copy, Check, ExternalLink, Clock, Shield, DollarSign } from 'lucide-react';
import { useState } from 'react';

const APIS: Record<string, {
  name: string;
  icon: string;
  price: number;
  category: string;
  description: string;
  longDescription: string;
  provider: string;
  calls: string;
  uptime: string;
  latency: string;
  params: { name: string; type: string; required: boolean; description: string }[];
  response: Record<string, unknown>;
}> = {
  weather: {
    name: 'Weather API',
    icon: '🌤️',
    price: 0.001,
    category: 'Data',
    description: 'Get current weather data for any city worldwide',
    longDescription: 'Access real-time weather data for over 200,000 cities worldwide. Get temperature, humidity, wind speed, conditions, and more. Data updated every 10 minutes.',
    provider: 'OpenWeatherMap',
    calls: '2.4M',
    uptime: '99.9%',
    latency: '120ms',
    params: [
      { name: 'city', type: 'string', required: true, description: 'City name (e.g., "Mumbai", "New York")' },
      { name: 'units', type: 'string', required: false, description: 'Units: metric (default), imperial' },
    ],
    response: { city: 'Mumbai', temperature: 32, humidity: 78, condition: 'Sunny', wind: { speed: 12, direction: 'SW' } },
  },
  news: {
    name: 'News API',
    icon: '📰',
    price: 0.002,
    category: 'Data',
    description: 'Fetch latest news headlines by topic',
    longDescription: 'Get breaking news headlines from 50,000+ sources worldwide. Filter by topic, language, country, or source. Perfect for AI agents that need current events data.',
    provider: 'NewsAPI',
    calls: '1.8M',
    uptime: '99.8%',
    latency: '200ms',
    params: [
      { name: 'topic', type: 'string', required: false, description: 'Topic to search (e.g., "AI", "technology")' },
      { name: 'limit', type: 'number', required: false, description: 'Number of headlines (default: 10)' },
      { name: 'language', type: 'string', required: false, description: 'Language code (e.g., "en", "es")' },
    ],
    response: { headlines: [{ title: 'AI Revolutionizes APIs', source: 'TechCrunch' }], total: 100 },
  },
  ai: {
    name: 'AI Inference',
    icon: '🤖',
    price: 0.005,
    category: 'AI',
    description: 'Run AI inference queries (GPT, Claude)',
    longDescription: 'Access multiple AI models through a single API. GPT-4, Claude, Gemini - all available via pay-per-query. No subscriptions, no rate limits based on tiers.',
    provider: 'Multi-Provider',
    calls: '890K',
    uptime: '99.5%',
    latency: '800ms',
    params: [
      { name: 'query', type: 'string', required: true, description: 'Your prompt or question' },
      { name: 'model', type: 'string', required: false, description: 'Model: gpt-4, claude-3, gemini (default: gpt-4)' },
      { name: 'maxTokens', type: 'number', required: false, description: 'Max response tokens (default: 500)' },
    ],
    response: { response: 'Hello! I can help you with...', model: 'gpt-4', tokens: 42 },
  },
  currency: {
    name: 'Currency Exchange',
    icon: '💱',
    price: 0.001,
    category: 'Finance',
    description: 'Live exchange rates for 170+ currencies',
    longDescription: 'Get real-time exchange rates for 170+ world currencies. Rates updated every minute. Perfect for fintech applications and trading bots.',
    provider: 'ExchangeRate',
    calls: '3.1M',
    uptime: '99.9%',
    latency: '80ms',
    params: [
      { name: 'from', type: 'string', required: true, description: 'Source currency (e.g., "USD")' },
      { name: 'to', type: 'string', required: true, description: 'Target currency (e.g., "EUR")' },
      { name: 'amount', type: 'number', required: false, description: 'Amount to convert (default: 1)' },
    ],
    response: { from: 'USD', to: 'EUR', rate: 0.92, amount: 100, result: 92 },
  },
  geolocation: {
    name: 'Geolocation',
    icon: '📍',
    price: 0.001,
    category: 'Geo',
    description: 'Get location data from IP address',
    longDescription: 'Convert IP addresses to physical locations. Get city, region, country, timezone, and ISP information. Useful for personalization and security.',
    provider: 'IPInfo',
    calls: '1.2M',
    uptime: '99.9%',
    latency: '50ms',
    params: [
      { name: 'ip', type: 'string', required: false, description: 'IP address (uses requester IP if not provided)' },
    ],
    response: { ip: '8.8.8.8', city: 'Mountain View', country: 'United States', timezone: 'America/Los_Angeles' },
  },
  'air-quality': {
    name: 'Air Quality',
    icon: '🌬️',
    price: 0.001,
    category: 'Data',
    description: 'Real-time air quality index and pollution data',
    longDescription: 'Get real-time air quality data including AQI, PM2.5, PM10, O3, NO2, and more. Data from 10,000+ monitoring stations worldwide.',
    provider: 'AirVisual',
    calls: '670K',
    uptime: '99.7%',
    latency: '150ms',
    params: [
      { name: 'city', type: 'string', required: true, description: 'City name' },
      { name: 'country', type: 'string', required: false, description: 'Country code (e.g., "IN", "US")' },
    ],
    response: { city: 'Delhi', aqi: 156, pm25: 78, status: 'Unhealthy for Sensitive Groups' },
  },
};

export default function ApiDetailPage() {
  const params = useParams();
  const apiId = params.id as string;
  const api = APIS[apiId];
  const [copied, setCopied] = useState(false);

  if (!api) {
    return (
      <main className="min-h-screen pt-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl font-bold mb-4">API Not Found</h1>
          <Link href="/marketplace" className="text-[#6366f1] hover:underline">
            ← Back to Marketplace
          </Link>
        </div>
      </main>
    );
  }

  const codeExample = `import { AgentMarket } from 'micropay-sdk'

const agent = new AgentMarket({ 
  secretKey: process.env.STELLAR_SECRET,
  network: 'testnet'
})

// Call ${api.name}
const result = await agent.get('${apiId}', {
  ${api.params.filter(p => p.required).map(p => `${p.name}: '...'`).join(',\n  ')}
})

console.log(result.data)
// Cost: $${api.price.toFixed(3)} USDC`;

  const copyCode = () => {
    navigator.clipboard.writeText(codeExample);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
          <Link href="/demo" className="btn-primary text-sm">Try Demo</Link>
        </div>
      </header>

      <div className="pt-24 pb-20 px-6">
        <div className="max-w-6xl mx-auto">
          <Link href="/marketplace" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8">
            <ArrowLeft className="w-4 h-4" />
            Back to Marketplace
          </Link>

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-10">
            <div className="flex items-start gap-4">
              <span className="text-6xl">{api.icon}</span>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-3xl font-bold">{api.name}</h1>
                  <span className="px-3 py-1 bg-[#1f2937] rounded-full text-sm">{api.category}</span>
                </div>
                <p className="text-gray-400 max-w-xl">{api.longDescription}</p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="text-3xl font-bold text-green-400">${api.price.toFixed(3)}</div>
              <div className="text-sm text-gray-500">per call</div>
              <Link href={`/demo?api=${apiId}`} className="btn-primary flex items-center gap-2 mt-2">
                <Zap className="w-4 h-4" />
                Try Now
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <div className="card p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
                <DollarSign className="w-4 h-4" />
                Total Calls
              </div>
              <div className="text-2xl font-bold">{api.calls}</div>
            </div>
            <div className="card p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
                <Shield className="w-4 h-4" />
                Uptime
              </div>
              <div className="text-2xl font-bold text-green-400">{api.uptime}</div>
            </div>
            <div className="card p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
                <Clock className="w-4 h-4" />
                Avg Latency
              </div>
              <div className="text-2xl font-bold">{api.latency}</div>
            </div>
            <div className="card p-4">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
                <ExternalLink className="w-4 h-4" />
                Provider
              </div>
              <div className="text-2xl font-bold">{api.provider}</div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Parameters */}
            <div className="card p-6">
              <h2 className="text-xl font-semibold mb-4">Parameters</h2>
              <div className="space-y-4">
                {api.params.map(param => (
                  <div key={param.name} className="bg-[#1f2937] rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <code className="text-[#6366f1] font-mono">{param.name}</code>
                      <span className="text-xs text-gray-500">{param.type}</span>
                      {param.required && (
                        <span className="text-xs bg-red-500/20 text-red-400 px-2 py-0.5 rounded">required</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-400">{param.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Response */}
            <div className="card p-6">
              <h2 className="text-xl font-semibold mb-4">Example Response</h2>
              <pre className="bg-[#1f2937] rounded-lg p-4 overflow-x-auto text-sm">
                <code className="text-gray-300">
                  {JSON.stringify(api.response, null, 2)}
                </code>
              </pre>
            </div>
          </div>

          {/* Code Example */}
          <div className="card p-6 mt-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Code className="w-5 h-5 text-gray-400" />
                <h2 className="text-xl font-semibold">Code Example</h2>
              </div>
              <button
                onClick={copyCode}
                className="flex items-center gap-2 px-3 py-1.5 bg-[#1f2937] rounded-lg text-sm hover:bg-[#374151] transition"
              >
                {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre className="bg-[#1f2937] rounded-lg p-4 overflow-x-auto text-sm">
              <code className="text-gray-300">{codeExample}</code>
            </pre>
          </div>
        </div>
      </div>
    </main>
  );
}
