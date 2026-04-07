import { NextRequest, NextResponse } from 'next/server';

// API Configuration
const APIS: Record<string, { price: number; handler: (params: Record<string, string>) => Promise<unknown> }> = {
  weather: {
    price: 0.001,
    handler: async (params) => ({
      city: params.city || 'Mumbai',
      temperature: Math.floor(Math.random() * 20) + 20,
      humidity: Math.floor(Math.random() * 40) + 40,
      condition: ['Sunny', 'Cloudy', 'Partly Cloudy', 'Clear'][Math.floor(Math.random() * 4)],
      wind: { speed: Math.floor(Math.random() * 20) + 5, direction: 'SW' },
      timestamp: new Date().toISOString(),
    }),
  },
  news: {
    price: 0.002,
    handler: async (params) => ({
      topic: params.topic || 'technology',
      headlines: [
        { title: 'AI Agents Now Using x402 Micropayments', source: 'TechCrunch' },
        { title: 'Stellar Network Sees Record USDC Volume', source: 'CoinDesk' },
        { title: 'The Future of API Monetization', source: 'Wired' },
      ],
      timestamp: new Date().toISOString(),
    }),
  },
  ai: {
    price: 0.005,
    handler: async (params) => ({
      query: params.query || 'Hello',
      response: 'Hello! I am an AI assistant accessible via x402 micropayments. How can I help you today?',
      model: 'gpt-4-turbo',
      tokens: Math.floor(Math.random() * 100) + 20,
      timestamp: new Date().toISOString(),
    }),
  },
  currency: {
    price: 0.001,
    handler: async (params) => {
      const rate = 0.92 + Math.random() * 0.02;
      const amount = parseFloat(params.amount) || 100;
      return {
        from: params.from || 'USD',
        to: params.to || 'EUR',
        amount,
        rate: rate.toFixed(4),
        result: (amount * rate).toFixed(2),
        timestamp: new Date().toISOString(),
      };
    },
  },
  geolocation: {
    price: 0.001,
    handler: async (params) => ({
      ip: params.ip || '8.8.8.8',
      city: 'Mountain View',
      region: 'California',
      country: 'United States',
      timezone: 'America/Los_Angeles',
      isp: 'Google LLC',
      timestamp: new Date().toISOString(),
    }),
  },
  'air-quality': {
    price: 0.001,
    handler: async (params) => ({
      city: params.city || 'Delhi',
      aqi: Math.floor(Math.random() * 200) + 50,
      pm25: Math.floor(Math.random() * 100) + 20,
      pm10: Math.floor(Math.random() * 150) + 30,
      o3: Math.floor(Math.random() * 50) + 10,
      status: ['Good', 'Moderate', 'Unhealthy for Sensitive Groups'][Math.floor(Math.random() * 3)],
      timestamp: new Date().toISOString(),
    }),
  },
};

// Provider wallet (receives payments)
const PROVIDER_WALLET = 'GC3BIP4AEPKE4XR3BKPYMFPX3T75MQB4QAQEA7XPISUPGQ4P6WRMH6SF';

// In-memory payment verification (for demo)
const verifiedPayments = new Set<string>();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ api: string }> }
) {
  const { api } = await params;
  const searchParams = request.nextUrl.searchParams;
  const apiConfig = APIS[api];

  if (!apiConfig) {
    return NextResponse.json(
      { error: 'API not found', available: Object.keys(APIS) },
      { status: 404 }
    );
  }

  // Check for payment proof
  const paymentProof = request.headers.get('X-Payment-Proof');

  if (!paymentProof) {
    // Return 402 Payment Required
    return NextResponse.json(
      {
        error: 'Payment Required',
        payment: {
          recipient: PROVIDER_WALLET,
          amount: apiConfig.price,
          asset: 'USDC',
          network: 'stellar:testnet',
          memo: `api:${api}`,
        },
      },
      {
        status: 402,
        headers: {
          'X-Payment-Required': 'true',
          'X-Payment-Recipient': PROVIDER_WALLET,
          'X-Payment-Amount': apiConfig.price.toString(),
          'X-Payment-Asset': 'USDC',
          'X-Payment-Network': 'stellar:testnet',
        },
      }
    );
  }

  // For demo purposes, accept any payment proof
  // In production, verify on Stellar network
  if (paymentProof.length < 10) {
    return NextResponse.json(
      { error: 'Invalid payment proof' },
      { status: 402 }
    );
  }

  // Mark payment as verified
  verifiedPayments.add(paymentProof);

  // Get query params
  const queryParams: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    queryParams[key] = value;
  });

  // Execute API handler
  try {
    const data = await apiConfig.handler(queryParams);
    return NextResponse.json({
      success: true,
      data,
      payment: {
        txHash: paymentProof,
        amount: apiConfig.price,
        verified: true,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'API execution failed', details: String(error) },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return NextResponse.json({}, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'X-Payment-Proof, Content-Type',
    },
  });
}
