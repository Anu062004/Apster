import * as StellarSdk from '@stellar/stellar-sdk';

/**
 * AgentMarket SDK Type Definitions
 */
type NetworkType = 'testnet' | 'mainnet';
interface AgentMarketConfig {
    /** Stellar secret key for signing transactions */
    secretKey?: string;
    /** Stellar public key (read-only mode if no secret) */
    publicKey?: string;
    /** Network to use */
    network?: NetworkType;
    /** Budget limits for spending control */
    budgetLimits?: BudgetLimits;
    /** Base URL for AgentMarket API */
    baseUrl?: string;
    /** Enable debug logging */
    debug?: boolean;
    /** Request timeout in milliseconds */
    timeout?: number;
}
interface BudgetLimits {
    /** Maximum USDC per single API call */
    maxPerCall: number;
    /** Maximum USDC per session */
    maxPerSession: number;
    /** Maximum USDC per provider (optional) */
    maxPerProvider?: number;
}
interface BudgetStatus {
    totalBudget: number;
    spent: number;
    remaining: number;
    limits: BudgetLimits;
    callCount: number;
}
interface ApiInfo {
    id: string;
    name: string;
    slug: string;
    description: string;
    category: ApiCategory;
    priceUsdc: number;
    endpoint: string;
    method: 'GET' | 'POST';
    provider: {
        name: string;
        stellarAddress: string;
    };
}
type ApiCategory = 'weather' | 'news' | 'air-quality' | 'currency' | 'geolocation' | 'ai' | 'data' | 'finance' | 'utilities';
interface PaymentRequired {
    statusCode: 402;
    payment: PaymentDetails;
}
interface PaymentDetails {
    recipient: string;
    amount: string;
    currency: 'USDC';
    memo: string;
    network: NetworkType;
    apiId: string;
    apiName: string;
    expiresAt: number;
}
interface PaymentProof {
    txHash: string;
    network: NetworkType;
    timestamp: number;
}
interface ApiResult<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    metadata: {
        apiName: string;
        txHash?: string;
        cost: number;
        latencyMs: number;
        timestamp: Date;
    };
}
interface WeatherResponse {
    city: string;
    country: string;
    temp: number;
    tempMin: number;
    tempMax: number;
    feelsLike: number;
    humidity: number;
    windSpeed: number;
    conditions: string;
    description: string;
    icon: string;
    sunrise: number;
    sunset: number;
}
interface AirQualityResponse {
    city: string;
    country: string;
    aqi: number;
    category: 'Good' | 'Moderate' | 'Unhealthy for Sensitive' | 'Unhealthy' | 'Very Unhealthy' | 'Hazardous';
    mainPollutant: string;
    pollutants: {
        pm25: number;
        pm10: number;
        o3: number;
        no2: number;
        so2: number;
        co: number;
    };
    healthRecommendation: string;
}
interface NewsArticle {
    title: string;
    source: string;
    author?: string;
    description?: string;
    url: string;
    imageUrl?: string;
    publishedAt: string;
}
interface NewsResponse {
    articles: NewsArticle[];
    totalResults: number;
    query: string;
}
interface CurrencyResponse {
    from: string;
    to: string;
    amount: number;
    rate: number;
    converted: number;
    timestamp: string;
}
interface GeolocationResponse {
    ip: string;
    city: string;
    region: string;
    country: string;
    countryCode: string;
    lat: number;
    lon: number;
    timezone: string;
    isp: string;
    org: string;
}
interface AIResponse {
    response: string;
    model: string;
    tokensUsed: number;
    finishReason: string;
}
interface SDKEvent {
    type: 'api_call' | 'payment_sent' | 'payment_confirmed' | 'error' | 'budget_warning';
    timestamp: Date;
    data: Record<string, unknown>;
}
type EventHandler = (event: SDKEvent) => void;
interface StellarBalance {
    xlm: string;
    usdc: string;
}
interface TransactionResult {
    success: boolean;
    txHash?: string;
    error?: string;
    ledger?: number;
}
declare class AgentMarketError extends Error {
    code: ErrorCode;
    details?: Record<string, unknown> | undefined;
    constructor(message: string, code: ErrorCode, details?: Record<string, unknown> | undefined);
}
type ErrorCode = 'INSUFFICIENT_BALANCE' | 'BUDGET_EXCEEDED' | 'PAYMENT_FAILED' | 'API_NOT_FOUND' | 'API_ERROR' | 'NETWORK_ERROR' | 'INVALID_CONFIG' | 'UNAUTHORIZED' | 'RATE_LIMITED';

/**
 * AgentMarket SDK - Core Client
 * The main interface for AI agents to access APIs via x402 micropayments
 */

declare class AgentMarket {
    private stellar;
    private x402;
    private config;
    private sessionSpent;
    private callCount;
    private eventHandlers;
    constructor(config?: AgentMarketConfig);
    /**
     * Get data from an API (main method)
     * Usage: const weather = await agent.get('weather', { city: 'Mumbai' })
     */
    get<T = unknown>(apiName: string, params?: Record<string, unknown>): Promise<ApiResult<T>>;
    /** Get weather data for a city */
    weather(city: string): Promise<ApiResult<WeatherResponse>>;
    /** Get air quality data for a city */
    airQuality(city: string): Promise<ApiResult<AirQualityResponse>>;
    /** Get news articles by topic */
    news(topic: string, limit?: number): Promise<ApiResult<NewsResponse>>;
    /** Convert currency */
    currency(from: string, to: string, amount?: number): Promise<ApiResult<CurrencyResponse>>;
    /** Get geolocation for an IP address */
    geolocation(ip: string): Promise<ApiResult<GeolocationResponse>>;
    /** Get AI inference response */
    ai(prompt: string, model?: string): Promise<ApiResult<AIResponse>>;
    /** Get current budget status */
    getBudgetStatus(): BudgetStatus;
    /** Update budget limits */
    setBudgetLimits(limits: Partial<BudgetLimits>): void;
    /** Reset session spending (start fresh) */
    resetSession(): void;
    /** Get wallet balances */
    getBalance(): Promise<{
        xlm: string;
        usdc: string;
    }>;
    /** Get wallet public key */
    getPublicKey(): string | null;
    /** Get explorer URL for a transaction */
    getExplorerUrl(txHash: string): string;
    /** List all available APIs */
    listApis(): ApiInfo[];
    /** Get info for a specific API */
    getApiInfo(apiName: string): ApiInfo | undefined;
    /** Get API price */
    getApiPrice(apiName: string): number | undefined;
    /** Subscribe to SDK events */
    on(handler: EventHandler): () => void;
    private emit;
    private checkBudget;
    private buildUrl;
    private createErrorResult;
}

/**
 * Stellar Client for AgentMarket SDK
 * Handles all Stellar blockchain interactions
 */

declare class StellarClient {
    private network;
    private server;
    private keypair;
    private config;
    constructor(network?: NetworkType, secretKey?: string);
    /** Get public key */
    get publicKey(): string | null;
    /** Get USDC asset for current network */
    get usdcAsset(): StellarSdk.Asset;
    /** Get account balances */
    getBalance(publicKey?: string): Promise<StellarBalance>;
    /** Send USDC payment */
    sendPayment(destination: string, amount: string, memo?: string): Promise<TransactionResult>;
    /** Verify a payment transaction */
    verifyPayment(txHash: string, expectedRecipient: string, expectedAmount: string): Promise<boolean>;
    /** Establish USDC trustline (required before receiving USDC) */
    establishTrustline(): Promise<TransactionResult>;
    /** Fund account on testnet via Friendbot */
    fundTestnetAccount(publicKey?: string): Promise<boolean>;
    /** Generate new keypair */
    static generateKeypair(): {
        publicKey: string;
        secretKey: string;
    };
    /** Get explorer URL for a transaction */
    getExplorerUrl(txHash: string): string;
}

/**
 * x402 Payment Protocol Implementation
 * Handles HTTP 402 Payment Required flow
 */

declare const X402_HEADERS: {
    readonly PAYMENT_PROOF: "X-Payment-Proof";
    readonly PAYMENT_TX_HASH: "X-Payment-TxHash";
    readonly PAYMENT_NETWORK: "X-Payment-Network";
};
interface X402Config {
    stellarClient: StellarClient;
    network: NetworkType;
    debug?: boolean;
}
declare class X402Client {
    private stellar;
    private network;
    private debug;
    constructor(config: X402Config);
    /**
     * Execute an x402 payment flow:
     * 1. Make initial request
     * 2. If 402 returned, extract payment details
     * 3. Send payment via Stellar
     * 4. Retry request with payment proof
     */
    executeWithPayment<T>(url: string, options?: RequestInit): Promise<{
        data: T;
        txHash: string;
        cost: number;
    }>;
    /**
     * Parse a 402 Payment Required response
     */
    private parsePaymentRequired;
    /**
     * Create headers with payment proof
     */
    private createPaymentProofHeaders;
    /**
     * Validate incoming payment proof (for server-side use)
     */
    validatePaymentProof(headers: Headers | Record<string, string>, expectedRecipient: string, expectedAmount: string): Promise<{
        valid: boolean;
        txHash?: string;
        error?: string;
    }>;
    /**
     * Make HTTP request with timeout
     */
    private makeRequest;
}
/**
 * Create a 402 Payment Required response (for API providers)
 */
declare function createPaymentRequiredResponse(payment: PaymentDetails): Response;

/**
 * AgentMarket SDK Constants
 * Contains deployed contract addresses and network configurations
 */
declare const CONTRACTS: {
    readonly testnet: {
        readonly budgetEnforcer: "CBCAATFEUDNV43RPERRZ66B76C2HIOJ7LJBG77F4KHAVU527Y3PLHPJB";
    };
    readonly mainnet: {
        readonly budgetEnforcer: "";
    };
};
declare const USDC_ASSETS: {
    readonly testnet: {
        readonly code: "USDC";
        readonly issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
    };
    readonly mainnet: {
        readonly code: "USDC";
        readonly issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
    };
};
declare const NETWORKS: {
    readonly testnet: {
        readonly networkPassphrase: "Test SDF Network ; September 2015";
        readonly horizonUrl: "https://horizon-testnet.stellar.org";
        readonly sorobanRpcUrl: "https://soroban-testnet.stellar.org";
        readonly friendbotUrl: "https://friendbot.stellar.org";
    };
    readonly mainnet: {
        readonly networkPassphrase: "Public Global Stellar Network ; September 2015";
        readonly horizonUrl: "https://horizon.stellar.org";
        readonly sorobanRpcUrl: "https://soroban.stellar.org";
        readonly friendbotUrl: "";
    };
};
declare const DEFAULT_API_PRICING: {
    readonly weather: 0.001;
    readonly 'air-quality': 0.001;
    readonly news: 0.002;
    readonly currency: 0.001;
    readonly geolocation: 0.001;
    readonly ai: 0.005;
    readonly default: 0.001;
};
declare const STROOPS_PER_USDC = 10000000;
declare function usdcToStroops(usdc: number): bigint;
declare function stroopsToUsdc(stroops: bigint): number;

export { type AIResponse, AgentMarket, type AgentMarketConfig, AgentMarketError, AgentMarket as AgentMarketSDK, type AirQualityResponse, type ApiCategory, type ApiInfo, type ApiResult, type BudgetLimits, type BudgetStatus, CONTRACTS, type CurrencyResponse, DEFAULT_API_PRICING, type ErrorCode, type EventHandler, type GeolocationResponse, NETWORKS, type NetworkType, type NewsArticle, type NewsResponse, type PaymentDetails, type PaymentProof, type PaymentRequired, type SDKEvent, STROOPS_PER_USDC, type StellarBalance, StellarClient, type TransactionResult, USDC_ASSETS, type WeatherResponse, X402Client, X402_HEADERS, createPaymentRequiredResponse, stroopsToUsdc, usdcToStroops };
