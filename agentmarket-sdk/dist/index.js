"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  AgentMarket: () => AgentMarket,
  AgentMarketError: () => AgentMarketError,
  AgentMarketSDK: () => AgentMarket,
  CONTRACTS: () => CONTRACTS,
  DEFAULT_API_PRICING: () => DEFAULT_API_PRICING,
  NETWORKS: () => NETWORKS2,
  STROOPS_PER_USDC: () => STROOPS_PER_USDC,
  StellarClient: () => StellarClient,
  USDC_ASSETS: () => USDC_ASSETS,
  X402Client: () => X402Client,
  X402_HEADERS: () => X402_HEADERS,
  createPaymentRequiredResponse: () => createPaymentRequiredResponse,
  stroopsToUsdc: () => stroopsToUsdc,
  usdcToStroops: () => usdcToStroops
});
module.exports = __toCommonJS(index_exports);

// src/stellar/client.ts
var StellarSdk = __toESM(require("@stellar/stellar-sdk"));
var NETWORKS = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    horizonUrl: "https://horizon-testnet.stellar.org",
    friendbotUrl: "https://friendbot.stellar.org"
  },
  mainnet: {
    networkPassphrase: "Public Global Stellar Network ; September 2015",
    horizonUrl: "https://horizon.stellar.org",
    friendbotUrl: ""
    // Not available on mainnet
  }
};
var USDC_TESTNET = {
  code: "USDC",
  issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
};
var USDC_MAINNET = {
  code: "USDC",
  issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN"
};
var StellarClient = class {
  network;
  server;
  keypair = null;
  config;
  constructor(network = "testnet", secretKey) {
    this.network = network;
    this.config = NETWORKS[network];
    this.server = new StellarSdk.Horizon.Server(this.config.horizonUrl);
    if (secretKey) {
      this.keypair = StellarSdk.Keypair.fromSecret(secretKey);
    }
  }
  /** Get public key */
  get publicKey() {
    return this.keypair?.publicKey() ?? null;
  }
  /** Get USDC asset for current network */
  get usdcAsset() {
    const usdc = this.network === "mainnet" ? USDC_MAINNET : USDC_TESTNET;
    return new StellarSdk.Asset(usdc.code, usdc.issuer);
  }
  /** Get account balances */
  async getBalance(publicKey) {
    const address = publicKey ?? this.publicKey;
    if (!address) {
      throw new Error("No public key provided");
    }
    try {
      const account = await this.server.loadAccount(address);
      let xlm = "0";
      let usdc = "0";
      for (const balance of account.balances) {
        if (balance.asset_type === "native") {
          xlm = balance.balance;
        } else if (balance.asset_type === "credit_alphanum4") {
          const usdcConfig = this.network === "mainnet" ? USDC_MAINNET : USDC_TESTNET;
          if (balance.asset_code === usdcConfig.code && balance.asset_issuer === usdcConfig.issuer) {
            usdc = balance.balance;
          }
        }
      }
      return { xlm, usdc };
    } catch (error) {
      if (error instanceof StellarSdk.NotFoundError) {
        return { xlm: "0", usdc: "0" };
      }
      throw error;
    }
  }
  /** Send USDC payment */
  async sendPayment(destination, amount, memo) {
    if (!this.keypair) {
      throw new Error("No secret key configured - cannot send payments");
    }
    try {
      const sourceAccount = await this.server.loadAccount(this.keypair.publicKey());
      const transactionBuilder = new StellarSdk.TransactionBuilder(sourceAccount, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: this.config.networkPassphrase
      }).addOperation(
        StellarSdk.Operation.payment({
          destination,
          asset: this.usdcAsset,
          amount
        })
      ).setTimeout(30);
      if (memo) {
        transactionBuilder.addMemo(StellarSdk.Memo.text(memo.slice(0, 28)));
      }
      const transaction = transactionBuilder.build();
      transaction.sign(this.keypair);
      const result = await this.server.submitTransaction(transaction);
      return {
        success: true,
        txHash: result.hash,
        ledger: result.ledger
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Payment failed";
      return {
        success: false,
        error: message
      };
    }
  }
  /** Verify a payment transaction */
  async verifyPayment(txHash, expectedRecipient, expectedAmount) {
    try {
      const operations = await this.server.operations().forTransaction(txHash).call();
      for (const op of operations.records) {
        if (op.type === "payment") {
          const paymentOp = op;
          const usdcConfig = this.network === "mainnet" ? USDC_MAINNET : USDC_TESTNET;
          if (paymentOp.to === expectedRecipient && paymentOp.asset_code === usdcConfig.code && paymentOp.asset_issuer === usdcConfig.issuer && parseFloat(paymentOp.amount) >= parseFloat(expectedAmount)) {
            return true;
          }
        }
      }
      return false;
    } catch {
      return false;
    }
  }
  /** Establish USDC trustline (required before receiving USDC) */
  async establishTrustline() {
    if (!this.keypair) {
      throw new Error("No secret key configured");
    }
    try {
      const sourceAccount = await this.server.loadAccount(this.keypair.publicKey());
      const transaction = new StellarSdk.TransactionBuilder(sourceAccount, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: this.config.networkPassphrase
      }).addOperation(
        StellarSdk.Operation.changeTrust({
          asset: this.usdcAsset
        })
      ).setTimeout(30).build();
      transaction.sign(this.keypair);
      const result = await this.server.submitTransaction(transaction);
      return {
        success: true,
        txHash: result.hash,
        ledger: result.ledger
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Trustline failed";
      return {
        success: false,
        error: message
      };
    }
  }
  /** Fund account on testnet via Friendbot */
  async fundTestnetAccount(publicKey) {
    if (this.network !== "testnet") {
      throw new Error("Friendbot only available on testnet");
    }
    const address = publicKey ?? this.publicKey;
    if (!address) {
      throw new Error("No public key provided");
    }
    try {
      const response = await fetch(
        `${NETWORKS.testnet.friendbotUrl}?addr=${address}`
      );
      return response.ok;
    } catch {
      return false;
    }
  }
  /** Generate new keypair */
  static generateKeypair() {
    const keypair = StellarSdk.Keypair.random();
    return {
      publicKey: keypair.publicKey(),
      secretKey: keypair.secret()
    };
  }
  /** Get explorer URL for a transaction */
  getExplorerUrl(txHash) {
    const baseUrl = this.network === "mainnet" ? "https://stellarchain.io" : "https://testnet.stellarchain.io";
    return `${baseUrl}/tx/${txHash}`;
  }
};

// src/x402/client.ts
var X402_HEADERS = {
  PAYMENT_PROOF: "X-Payment-Proof",
  PAYMENT_TX_HASH: "X-Payment-TxHash",
  PAYMENT_NETWORK: "X-Payment-Network"
};
var X402Client = class {
  stellar;
  network;
  debug;
  constructor(config) {
    this.stellar = config.stellarClient;
    this.network = config.network;
    this.debug = config.debug ?? false;
  }
  /**
   * Execute an x402 payment flow:
   * 1. Make initial request
   * 2. If 402 returned, extract payment details
   * 3. Send payment via Stellar
   * 4. Retry request with payment proof
   */
  async executeWithPayment(url, options = {}) {
    const initialResponse = await this.makeRequest(url, options);
    if (initialResponse.status !== 402) {
      if (!initialResponse.ok) {
        throw new Error(`API error: ${initialResponse.status} ${initialResponse.statusText}`);
      }
      const data2 = await initialResponse.json();
      return { data: data2, txHash: "", cost: 0 };
    }
    const paymentDetails = await this.parsePaymentRequired(initialResponse);
    if (this.debug) {
      console.log("[x402] Payment required:", paymentDetails);
    }
    const paymentResult = await this.stellar.sendPayment(
      paymentDetails.recipient,
      paymentDetails.amount,
      paymentDetails.memo
    );
    if (!paymentResult.success || !paymentResult.txHash) {
      throw new Error(`Payment failed: ${paymentResult.error}`);
    }
    if (this.debug) {
      console.log("[x402] Payment sent:", paymentResult.txHash);
    }
    const proof = {
      txHash: paymentResult.txHash,
      network: this.network,
      timestamp: Date.now()
    };
    const retryResponse = await this.makeRequest(url, {
      ...options,
      headers: {
        ...options.headers,
        ...this.createPaymentProofHeaders(proof)
      }
    });
    if (!retryResponse.ok) {
      throw new Error(`API error after payment: ${retryResponse.status}`);
    }
    const data = await retryResponse.json();
    return {
      data,
      txHash: paymentResult.txHash,
      cost: parseFloat(paymentDetails.amount)
    };
  }
  /**
   * Parse a 402 Payment Required response
   */
  async parsePaymentRequired(response) {
    try {
      const body = await response.json();
      if (!body.payment) {
        throw new Error("Invalid 402 response: missing payment details");
      }
      const payment = body.payment;
      if (!payment.recipient || !payment.amount) {
        throw new Error("Invalid payment details: missing recipient or amount");
      }
      return {
        recipient: String(payment.recipient),
        amount: String(payment.amount),
        currency: payment.currency ?? "USDC",
        memo: String(payment.memo ?? ""),
        network: payment.network ?? this.network,
        apiId: String(payment.apiId ?? ""),
        apiName: String(payment.apiName ?? ""),
        expiresAt: Number(payment.expiresAt) || Date.now() + 3e5
        // 5 min default
      };
    } catch (error) {
      throw new Error(`Failed to parse 402 response: ${error}`);
    }
  }
  /**
   * Create headers with payment proof
   */
  createPaymentProofHeaders(proof) {
    return {
      [X402_HEADERS.PAYMENT_PROOF]: JSON.stringify(proof),
      [X402_HEADERS.PAYMENT_TX_HASH]: proof.txHash,
      [X402_HEADERS.PAYMENT_NETWORK]: proof.network
    };
  }
  /**
   * Validate incoming payment proof (for server-side use)
   */
  async validatePaymentProof(headers, expectedRecipient, expectedAmount) {
    try {
      const proofHeader = headers instanceof Headers ? headers.get(X402_HEADERS.PAYMENT_PROOF) : headers[X402_HEADERS.PAYMENT_PROOF];
      if (!proofHeader) {
        return { valid: false, error: "Missing payment proof header" };
      }
      const proof = JSON.parse(proofHeader);
      const maxAge = 5 * 60 * 1e3;
      if (Date.now() - proof.timestamp > maxAge) {
        return { valid: false, error: "Payment proof expired" };
      }
      const isValid = await this.stellar.verifyPayment(
        proof.txHash,
        expectedRecipient,
        expectedAmount
      );
      if (!isValid) {
        return { valid: false, error: "Payment verification failed" };
      }
      return { valid: true, txHash: proof.txHash };
    } catch (error) {
      return {
        valid: false,
        error: `Validation error: ${error instanceof Error ? error.message : "Unknown"}`
      };
    }
  }
  /**
   * Make HTTP request with timeout
   */
  async makeRequest(url, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3e4);
    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          ...options.headers
        }
      });
      return response;
    } finally {
      clearTimeout(timeout);
    }
  }
};
function createPaymentRequiredResponse(payment) {
  return new Response(
    JSON.stringify({
      error: "Payment Required",
      message: `This API requires payment of ${payment.amount} ${payment.currency}`,
      payment
    }),
    {
      status: 402,
      headers: {
        "Content-Type": "application/json"
      }
    }
  );
}

// src/core/client.ts
var DEFAULT_CONFIG = {
  network: "testnet",
  budgetLimits: {
    maxPerCall: 0.01,
    maxPerSession: 1,
    maxPerProvider: 0.5
  },
  baseUrl: "https://agentmarket.io/api",
  debug: false,
  timeout: 3e4
};
var API_REGISTRY = {
  weather: {
    id: "weather",
    name: "Weather",
    slug: "weather",
    description: "Real-time weather data by city",
    category: "weather",
    priceUsdc: 1e-3,
    endpoint: "/proxy/weather",
    method: "GET",
    provider: { name: "AgentMarket", stellarAddress: "" }
  },
  "air-quality": {
    id: "air-quality",
    name: "Air Quality",
    slug: "air-quality",
    description: "Air quality index and pollutant levels",
    category: "air-quality",
    priceUsdc: 1e-3,
    endpoint: "/proxy/air-quality",
    method: "GET",
    provider: { name: "AgentMarket", stellarAddress: "" }
  },
  news: {
    id: "news",
    name: "News",
    slug: "news",
    description: "Top headlines by topic",
    category: "news",
    priceUsdc: 2e-3,
    endpoint: "/proxy/news",
    method: "GET",
    provider: { name: "AgentMarket", stellarAddress: "" }
  },
  currency: {
    id: "currency",
    name: "Currency",
    slug: "currency",
    description: "Live currency exchange rates",
    category: "currency",
    priceUsdc: 1e-3,
    endpoint: "/proxy/currency",
    method: "GET",
    provider: { name: "AgentMarket", stellarAddress: "" }
  },
  geolocation: {
    id: "geolocation",
    name: "Geolocation",
    slug: "geolocation",
    description: "IP geolocation lookup",
    category: "geolocation",
    priceUsdc: 1e-3,
    endpoint: "/proxy/geolocation",
    method: "GET",
    provider: { name: "AgentMarket", stellarAddress: "" }
  },
  ai: {
    id: "ai",
    name: "AI Inference",
    slug: "ai",
    description: "AI model inference",
    category: "ai",
    priceUsdc: 5e-3,
    endpoint: "/proxy/ai",
    method: "POST",
    provider: { name: "AgentMarket", stellarAddress: "" }
  }
};
var AgentMarket = class {
  stellar;
  x402;
  config;
  sessionSpent = 0;
  callCount = 0;
  eventHandlers = [];
  constructor(config = {}) {
    this.config = {
      ...DEFAULT_CONFIG,
      ...config,
      budgetLimits: {
        ...DEFAULT_CONFIG.budgetLimits,
        ...config.budgetLimits
      }
    };
    this.stellar = new StellarClient(
      this.config.network,
      this.config.secretKey
    );
    this.x402 = new X402Client({
      stellarClient: this.stellar,
      network: this.config.network,
      debug: this.config.debug
    });
    if (this.config.debug) {
      console.log("[AgentMarket] Initialized with config:", {
        network: this.config.network,
        baseUrl: this.config.baseUrl,
        budgetLimits: this.config.budgetLimits,
        publicKey: this.stellar.publicKey
      });
    }
  }
  /**
   * Get data from an API (main method)
   * Usage: const weather = await agent.get('weather', { city: 'Mumbai' })
   */
  async get(apiName, params = {}) {
    const startTime = Date.now();
    try {
      const api = this.getApiInfo(apiName);
      if (!api) {
        return this.createErrorResult(apiName, `API '${apiName}' not found`, startTime);
      }
      const budgetCheck = this.checkBudget(api.priceUsdc);
      if (!budgetCheck.allowed) {
        return this.createErrorResult(apiName, budgetCheck.reason, startTime);
      }
      const url = this.buildUrl(api.endpoint, params);
      this.emit({
        type: "api_call",
        timestamp: /* @__PURE__ */ new Date(),
        data: { apiName, params, price: api.priceUsdc }
      });
      const { data, txHash, cost } = await this.x402.executeWithPayment(url);
      this.sessionSpent += cost;
      this.callCount++;
      if (txHash) {
        this.emit({
          type: "payment_confirmed",
          timestamp: /* @__PURE__ */ new Date(),
          data: {
            apiName,
            txHash,
            cost,
            explorerUrl: this.stellar.getExplorerUrl(txHash)
          }
        });
      }
      const remaining = this.config.budgetLimits.maxPerSession - this.sessionSpent;
      if (remaining < this.config.budgetLimits.maxPerCall * 2) {
        this.emit({
          type: "budget_warning",
          timestamp: /* @__PURE__ */ new Date(),
          data: { remaining, spent: this.sessionSpent }
        });
      }
      return {
        success: true,
        data,
        metadata: {
          apiName,
          txHash: txHash || void 0,
          cost,
          latencyMs: Date.now() - startTime,
          timestamp: /* @__PURE__ */ new Date()
        }
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      this.emit({
        type: "error",
        timestamp: /* @__PURE__ */ new Date(),
        data: { apiName, error: message }
      });
      return this.createErrorResult(apiName, message, startTime);
    }
  }
  // ============ Typed API Methods ============
  /** Get weather data for a city */
  async weather(city) {
    return this.get("weather", { city });
  }
  /** Get air quality data for a city */
  async airQuality(city) {
    return this.get("air-quality", { city });
  }
  /** Get news articles by topic */
  async news(topic, limit = 10) {
    return this.get("news", { topic, limit });
  }
  /** Convert currency */
  async currency(from, to, amount = 1) {
    return this.get("currency", { from, to, amount });
  }
  /** Get geolocation for an IP address */
  async geolocation(ip) {
    return this.get("geolocation", { ip });
  }
  /** Get AI inference response */
  async ai(prompt, model) {
    return this.get("ai", { prompt, model });
  }
  // ============ Budget Management ============
  /** Get current budget status */
  getBudgetStatus() {
    return {
      totalBudget: this.config.budgetLimits.maxPerSession,
      spent: this.sessionSpent,
      remaining: this.config.budgetLimits.maxPerSession - this.sessionSpent,
      limits: this.config.budgetLimits,
      callCount: this.callCount
    };
  }
  /** Update budget limits */
  setBudgetLimits(limits) {
    this.config.budgetLimits = {
      ...this.config.budgetLimits,
      ...limits
    };
  }
  /** Reset session spending (start fresh) */
  resetSession() {
    this.sessionSpent = 0;
    this.callCount = 0;
  }
  // ============ Wallet Management ============
  /** Get wallet balances */
  async getBalance() {
    return this.stellar.getBalance();
  }
  /** Get wallet public key */
  getPublicKey() {
    return this.stellar.publicKey;
  }
  /** Get explorer URL for a transaction */
  getExplorerUrl(txHash) {
    return this.stellar.getExplorerUrl(txHash);
  }
  // ============ API Registry ============
  /** List all available APIs */
  listApis() {
    return Object.values(API_REGISTRY);
  }
  /** Get info for a specific API */
  getApiInfo(apiName) {
    return API_REGISTRY[apiName.toLowerCase()];
  }
  /** Get API price */
  getApiPrice(apiName) {
    return API_REGISTRY[apiName.toLowerCase()]?.priceUsdc;
  }
  // ============ Event Handling ============
  /** Subscribe to SDK events */
  on(handler) {
    this.eventHandlers.push(handler);
    return () => {
      this.eventHandlers = this.eventHandlers.filter((h) => h !== handler);
    };
  }
  emit(event) {
    for (const handler of this.eventHandlers) {
      try {
        handler(event);
      } catch (e) {
        console.error("[AgentMarket] Event handler error:", e);
      }
    }
  }
  // ============ Private Helpers ============
  checkBudget(price) {
    const { maxPerCall, maxPerSession } = this.config.budgetLimits;
    if (price > maxPerCall) {
      return {
        allowed: false,
        reason: `Price ${price} USDC exceeds max per call (${maxPerCall} USDC)`
      };
    }
    if (this.sessionSpent + price > maxPerSession) {
      return {
        allowed: false,
        reason: `Would exceed session budget. Spent: ${this.sessionSpent}, Limit: ${maxPerSession}`
      };
    }
    return { allowed: true };
  }
  buildUrl(endpoint, params) {
    const url = new URL(endpoint, this.config.baseUrl);
    for (const [key, value] of Object.entries(params)) {
      if (value !== void 0 && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
    return url.toString();
  }
  createErrorResult(apiName, error, startTime) {
    return {
      success: false,
      error,
      metadata: {
        apiName,
        cost: 0,
        latencyMs: Date.now() - startTime,
        timestamp: /* @__PURE__ */ new Date()
      }
    };
  }
};

// src/constants.ts
var CONTRACTS = {
  testnet: {
    budgetEnforcer: "CBCAATFEUDNV43RPERRZ66B76C2HIOJ7LJBG77F4KHAVU527Y3PLHPJB"
  },
  mainnet: {
    budgetEnforcer: ""
    // To be deployed
  }
};
var USDC_ASSETS = {
  testnet: {
    code: "USDC",
    issuer: "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"
  },
  mainnet: {
    code: "USDC",
    issuer: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN"
  }
};
var NETWORKS2 = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    horizonUrl: "https://horizon-testnet.stellar.org",
    sorobanRpcUrl: "https://soroban-testnet.stellar.org",
    friendbotUrl: "https://friendbot.stellar.org"
  },
  mainnet: {
    networkPassphrase: "Public Global Stellar Network ; September 2015",
    horizonUrl: "https://horizon.stellar.org",
    sorobanRpcUrl: "https://soroban.stellar.org",
    friendbotUrl: ""
  }
};
var DEFAULT_API_PRICING = {
  weather: 1e-3,
  "air-quality": 1e-3,
  news: 2e-3,
  currency: 1e-3,
  geolocation: 1e-3,
  ai: 5e-3,
  default: 1e-3
};
var STROOPS_PER_USDC = 1e7;
function usdcToStroops(usdc) {
  return BigInt(Math.floor(usdc * STROOPS_PER_USDC));
}
function stroopsToUsdc(stroops) {
  return Number(stroops) / STROOPS_PER_USDC;
}

// src/types/index.ts
var AgentMarketError = class extends Error {
  constructor(message, code, details) {
    super(message);
    this.code = code;
    this.details = details;
    this.name = "AgentMarketError";
  }
  code;
  details;
};
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AgentMarket,
  AgentMarketError,
  AgentMarketSDK,
  CONTRACTS,
  DEFAULT_API_PRICING,
  NETWORKS,
  STROOPS_PER_USDC,
  StellarClient,
  USDC_ASSETS,
  X402Client,
  X402_HEADERS,
  createPaymentRequiredResponse,
  stroopsToUsdc,
  usdcToStroops
});
