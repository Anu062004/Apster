/**
 * AgentMarket CLI - Types
 */
interface Config {
    stellarNetwork: 'testnet' | 'mainnet';
    secretKey?: string;
    publicKey?: string;
    marketplaceUrl: string;
    budgetLimit: number;
    contractId?: string;
}
interface ApiInfo {
    name: string;
    slug: string;
    description: string;
    category: string;
    priceUsdc: number;
    endpoint: string;
    provider: string;
}
interface WalletInfo {
    publicKey: string;
    network: 'testnet' | 'mainnet';
    xlmBalance: string;
    usdcBalance: string;
}
interface CallResult {
    success: boolean;
    data?: unknown;
    error?: string;
    txHash?: string;
    amountPaid?: number;
    latencyMs?: number;
}
interface BudgetStatus {
    totalBudget: number;
    spent: number;
    remaining: number;
    callsToday: number;
    lastCall?: string;
}
interface TransactionRecord {
    txHash: string;
    api: string;
    amount: number;
    timestamp: string;
    success: boolean;
}

/**
 * AgentMarket CLI - Stellar Client
 */

declare class StellarClient {
    private network;
    private server;
    private keypair;
    constructor(network?: 'testnet' | 'mainnet');
    setSecretKey(secretKey: string): void;
    getPublicKey(): string | null;
    getWalletInfo(): Promise<WalletInfo | null>;
    fundTestnetAccount(): Promise<string | null>;
    sendPayment(destination: string, amount: string, memo?: string): Promise<{
        txHash: string;
        success: boolean;
    } | null>;
    verifyTransaction(txHash: string): Promise<boolean>;
    generateKeypair(): {
        publicKey: string;
        secretKey: string;
    };
}

/**
 * AgentMarket CLI - API Client
 */

declare function listApis(category?: string): ApiInfo[];
declare function getApiInfo(slug: string): ApiInfo | undefined;
declare function callApi(slug: string, params: Record<string, unknown>, stellarClient: StellarClient): Promise<CallResult>;

/**
 * AgentMarket CLI - Configuration
 */

declare function loadConfig(): Config;
declare function saveConfig(config: Partial<Config>): void;
declare function loadHistory(): {
    calls: {
        api: string;
        timestamp: string;
        amount: number;
        txHash: string;
    }[];
};
declare function appendHistory(call: {
    api: string;
    timestamp: string;
    amount: number;
    txHash: string;
}): void;

export { type ApiInfo, type BudgetStatus, type CallResult, type Config, StellarClient, type TransactionRecord, type WalletInfo, appendHistory, callApi, getApiInfo, listApis, loadConfig, loadHistory, saveConfig };
