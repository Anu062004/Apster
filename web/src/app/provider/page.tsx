'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Plus, DollarSign, TrendingUp, Activity, Settings } from 'lucide-react';

interface ApiListing {
  id: string;
  name: string;
  icon: string;
  price: number;
  calls: number;
  revenue: number;
  status: 'active' | 'paused';
}

const mockApis: ApiListing[] = [
  { id: 'weather', name: 'Weather API', icon: '🌤️', price: 0.001, calls: 12450, revenue: 12.45, status: 'active' },
  { id: 'news', name: 'News API', icon: '📰', price: 0.002, calls: 8320, revenue: 16.64, status: 'active' },
];

const mockTransactions = [
  { id: '1', api: 'Weather API', caller: 'GC3B...H6SF', amount: 0.001, time: '2 min ago', txHash: 'c8b227...' },
  { id: '2', api: 'News API', caller: 'GDKP...4XYZ', amount: 0.002, time: '5 min ago', txHash: 'a1b2c3...' },
  { id: '3', api: 'Weather API', caller: 'GBCD...9ABC', amount: 0.001, time: '8 min ago', txHash: 'd4e5f6...' },
];

export default function ProviderDashboard() {
  const [showRegister, setShowRegister] = useState(false);
  const [walletConnected] = useState(true);
  const [apis] = useState<ApiListing[]>(mockApis);

  const totalRevenue = apis.reduce((sum, api) => sum + api.revenue, 0);
  const totalCalls = apis.reduce((sum, api) => sum + api.calls, 0);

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
            <Link href="/marketplace" className="text-gray-400 hover:text-white transition">Marketplace</Link>
            <Link href="/docs" className="text-gray-400 hover:text-white transition">Docs</Link>
            <Link href="/demo" className="text-gray-400 hover:text-white transition">Live Demo</Link>
          </nav>
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-400">
              {walletConnected ? '✓ Wallet Connected' : 'Connect Wallet'}
            </div>
          </div>
        </div>
      </header>

      <div className="pt-24 pb-20 px-6">
        <div className="max-w-6xl mx-auto">
          <Link href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-8">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Provider Dashboard</h1>
              <p className="text-gray-400">Manage your APIs and track earnings</p>
            </div>
            <button
              onClick={() => setShowRegister(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Register New API
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-10">
            <div className="card p-6">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <DollarSign className="w-4 h-4" />
                Total Revenue
              </div>
              <div className="text-3xl font-bold text-green-400">${totalRevenue.toFixed(2)}</div>
              <div className="text-xs text-gray-500 mt-1">USDC earned</div>
            </div>
            <div className="card p-6">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <Activity className="w-4 h-4" />
                Total Calls
              </div>
              <div className="text-3xl font-bold">{totalCalls.toLocaleString()}</div>
              <div className="text-xs text-gray-500 mt-1">API requests</div>
            </div>
            <div className="card p-6">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <TrendingUp className="w-4 h-4" />
                Active APIs
              </div>
              <div className="text-3xl font-bold">{apis.filter(a => a.status === 'active').length}</div>
              <div className="text-xs text-gray-500 mt-1">Listed on marketplace</div>
            </div>
            <div className="card p-6">
              <div className="flex items-center gap-2 text-gray-400 text-sm mb-2">
                <Settings className="w-4 h-4" />
                Avg Revenue/Call
              </div>
              <div className="text-3xl font-bold">${(totalRevenue / totalCalls * 1000).toFixed(3)}</div>
              <div className="text-xs text-gray-500 mt-1">per 1K calls</div>
            </div>
          </div>

          {/* APIs Table */}
          <div className="card p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Your APIs</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-gray-400 text-sm border-b border-[#27272a]">
                    <th className="pb-3">API</th>
                    <th className="pb-3">Price</th>
                    <th className="pb-3">Total Calls</th>
                    <th className="pb-3">Revenue</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {apis.map(api => (
                    <tr key={api.id} className="border-b border-[#27272a]/50">
                      <td className="py-4">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{api.icon}</span>
                          <span className="font-medium">{api.name}</span>
                        </div>
                      </td>
                      <td className="py-4 text-green-400">${api.price.toFixed(3)}</td>
                      <td className="py-4">{api.calls.toLocaleString()}</td>
                      <td className="py-4 font-medium">${api.revenue.toFixed(2)}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 rounded text-xs ${
                          api.status === 'active' 
                            ? 'bg-green-500/20 text-green-400' 
                            : 'bg-yellow-500/20 text-yellow-400'
                        }`}>
                          {api.status}
                        </span>
                      </td>
                      <td className="py-4">
                        <button className="text-gray-400 hover:text-white text-sm">Edit</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="card p-6">
            <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
            <div className="space-y-3">
              {mockTransactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 bg-[#1f2937] rounded-lg">
                  <div className="flex items-center gap-4">
                    <div>
                      <div className="font-medium">{tx.api}</div>
                      <div className="text-sm text-gray-400">from {tx.caller}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-green-400 font-medium">+${tx.amount.toFixed(3)}</div>
                    <div className="text-xs text-gray-500">{tx.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Register Modal */}
      {showRegister && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="card p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Register New API</h2>
            <form onSubmit={(e) => { e.preventDefault(); setShowRegister(false); }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">API Name</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-[#1f2937] border border-[#374151] rounded-lg focus:outline-none focus:border-[#6366f1]"
                    placeholder="My Weather API"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Description</label>
                  <textarea
                    className="w-full px-4 py-2 bg-[#1f2937] border border-[#374151] rounded-lg focus:outline-none focus:border-[#6366f1] h-24"
                    placeholder="Describe what your API does..."
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Endpoint URL</label>
                  <input
                    type="url"
                    className="w-full px-4 py-2 bg-[#1f2937] border border-[#374151] rounded-lg focus:outline-none focus:border-[#6366f1]"
                    placeholder="https://api.example.com/v1/data"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Category</label>
                  <select className="w-full px-4 py-2 bg-[#1f2937] border border-[#374151] rounded-lg focus:outline-none focus:border-[#6366f1]">
                    <option>Data</option>
                    <option>AI</option>
                    <option>Finance</option>
                    <option>Geo</option>
                    <option>Utilities</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Price per Call (USDC)</label>
                  <input
                    type="number"
                    step="0.001"
                    min="0.001"
                    className="w-full px-4 py-2 bg-[#1f2937] border border-[#374151] rounded-lg focus:outline-none focus:border-[#6366f1]"
                    placeholder="0.001"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Stellar Address (for payments)</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2 bg-[#1f2937] border border-[#374151] rounded-lg focus:outline-none focus:border-[#6366f1] text-sm"
                    placeholder="GABC...XYZ"
                    defaultValue="GC3BIP4AEPKE4XR3BKPYMFPX3T75MQB4QAQEA7XPISUPGQ4P6WRMH6SF"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowRegister(false)}
                  className="flex-1 px-4 py-2 bg-[#1f2937] rounded-lg hover:bg-[#374151] transition"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  Register API
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
