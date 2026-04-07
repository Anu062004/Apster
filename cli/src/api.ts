/**
 * AgentMarket CLI - API Client
 */

import { loadConfig, appendHistory } from './config';
import { StellarClient } from './stellar';
import { ApiInfo, CallResult } from './types';

// Mock API registry (in production, fetch from marketplace)
const API_REGISTRY: ApiInfo[] = [
  {
    name: 'Weather',
    slug: 'weather',
    description: 'Get current weather data for any city worldwide',
    category: 'Data',
    priceUsdc: 0.001,
    endpoint: '/api/proxy/weather',
    provider: 'AgentMarket',
  },
  {
    name: 'Air Quality',
    slug: 'air-quality',
    description: 'Get real-time air quality index and pollution data',
    category: 'Data',
    priceUsdc: 0.001,
    endpoint: '/api/proxy/air-quality',
    provider: 'AgentMarket',
  },
  {
    name: 'News',
    slug: 'news',
    description: 'Fetch latest news headlines by topic',
    category: 'Data',
    priceUsdc: 0.002,
    endpoint: '/api/proxy/news',
    provider: 'AgentMarket',
  },
  {
    name: 'Currency Exchange',
    slug: 'currency',
    description: 'Convert between currencies with live rates',
    category: 'Finance',
    priceUsdc: 0.001,
    endpoint: '/api/proxy/currency',
    provider: 'AgentMarket',
  },
  {
    name: 'Geolocation',
    slug: 'geolocation',
    description: 'Get location data from IP address',
    category: 'Geo',
    priceUsdc: 0.001,
    endpoint: '/api/proxy/geolocation',
    provider: 'AgentMarket',
  },
  {
    name: 'AI Inference',
    slug: 'ai',
    description: 'Run AI inference queries (GPT, Claude)',
    category: 'AI',
    priceUsdc: 0.005,
    endpoint: '/api/proxy/ai',
    provider: 'AgentMarket',
  },
];

// AgentMarket wallet for receiving payments
const AGENTMARKET_WALLET = 'GAXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';

export function listApis(category?: string): ApiInfo[] {
  if (category) {
    return API_REGISTRY.filter(
      (api) => api.category.toLowerCase() === category.toLowerCase()
    );
  }
  return API_REGISTRY;
}

export function getApiInfo(slug: string): ApiInfo | undefined {
  return API_REGISTRY.find((api) => api.slug === slug);
}

export async function callApi(
  slug: string,
  params: Record<string, unknown>,
  stellarClient: StellarClient
): Promise<CallResult> {
  const startTime = Date.now();
  const api = getApiInfo(slug);

  if (!api) {
    return {
      success: false,
      error: `API not found: ${slug}`,
    };
  }

  const config = loadConfig();

  // 1. Check wallet balance
  const wallet = await stellarClient.getWalletInfo();
  if (!wallet) {
    return {
      success: false,
      error: 'Wallet not configured. Run: agentmarket init',
    };
  }

  const usdcBalance = parseFloat(wallet.usdcBalance);
  if (usdcBalance < api.priceUsdc) {
    return {
      success: false,
      error: `Insufficient USDC balance. Need ${api.priceUsdc}, have ${usdcBalance}`,
    };
  }

  // 2. Make initial request (will get 402)
  const baseUrl = config.marketplaceUrl;
  const url = `${baseUrl}${api.endpoint}`;

  try {
    const initialResponse = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    // 3. If 402, make payment
    if (initialResponse.status === 402) {
      const paymentDetails = await initialResponse.json() as { payment?: { recipient?: string; amount?: string; memo?: string } };
      
      const recipient = paymentDetails.payment?.recipient || AGENTMARKET_WALLET;
      const amount = paymentDetails.payment?.amount || api.priceUsdc.toString();
      const memo = paymentDetails.payment?.memo || `am:${slug}:${Date.now()}`;

      // Send USDC payment
      const paymentResult = await stellarClient.sendPayment(recipient, amount, memo);
      
      if (!paymentResult?.success) {
        return {
          success: false,
          error: 'Payment failed',
        };
      }

      // 4. Retry with payment proof
      const retryResponse = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Payment-Proof': paymentResult.txHash,
          'X-Stellar-Network': config.stellarNetwork,
        },
        body: JSON.stringify(params),
      });

      if (!retryResponse.ok) {
        return {
          success: false,
          error: `API call failed: ${retryResponse.status}`,
          txHash: paymentResult.txHash,
          amountPaid: api.priceUsdc,
        };
      }

      const data = await retryResponse.json();
      const latencyMs = Date.now() - startTime;

      // Record in history
      appendHistory({
        api: slug,
        timestamp: new Date().toISOString(),
        amount: api.priceUsdc,
        txHash: paymentResult.txHash,
      });

      return {
        success: true,
        data,
        txHash: paymentResult.txHash,
        amountPaid: api.priceUsdc,
        latencyMs,
      };
    }

    // If not 402, API might be free or error
    if (initialResponse.ok) {
      const data = await initialResponse.json();
      return {
        success: true,
        data,
        latencyMs: Date.now() - startTime,
      };
    }

    return {
      success: false,
      error: `Unexpected response: ${initialResponse.status}`,
    };
  } catch (error) {
    return {
      success: false,
      error: `Request failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}
