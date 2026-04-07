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
  StellarClient: () => StellarClient,
  appendHistory: () => appendHistory,
  callApi: () => callApi,
  getApiInfo: () => getApiInfo,
  listApis: () => listApis,
  loadConfig: () => loadConfig,
  loadHistory: () => loadHistory,
  saveConfig: () => saveConfig
});
module.exports = __toCommonJS(index_exports);

// src/stellar.ts
var StellarSdk = __toESM(require("@stellar/stellar-sdk"));
var NETWORKS = {
  testnet: {
    networkPassphrase: StellarSdk.Networks.TESTNET,
    horizonUrl: "https://horizon-testnet.stellar.org",
    sorobanUrl: "https://soroban-testnet.stellar.org"
  },
  mainnet: {
    networkPassphrase: StellarSdk.Networks.PUBLIC,
    horizonUrl: "https://horizon.stellar.org",
    sorobanUrl: "https://mainnet.stellar.org"
  }
};
var USDC_TESTNET_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
var USDC_MAINNET_ISSUER = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
var StellarClient = class {
  network;
  server;
  keypair = null;
  constructor(network = "testnet") {
    this.network = network;
    const config = NETWORKS[network];
    this.server = new StellarSdk.Horizon.Server(config.horizonUrl);
  }
  setSecretKey(secretKey) {
    this.keypair = StellarSdk.Keypair.fromSecret(secretKey);
  }
  getPublicKey() {
    return this.keypair?.publicKey() || null;
  }
  async getWalletInfo() {
    if (!this.keypair) return null;
    try {
      const account = await this.server.loadAccount(this.keypair.publicKey());
      let xlmBalance = "0";
      let usdcBalance = "0";
      const usdcIssuer = this.network === "testnet" ? USDC_TESTNET_ISSUER : USDC_MAINNET_ISSUER;
      for (const balance of account.balances) {
        if (balance.asset_type === "native") {
          xlmBalance = balance.balance;
        } else if (balance.asset_type !== "liquidity_pool_shares" && balance.asset_code === "USDC" && balance.asset_issuer === usdcIssuer) {
          usdcBalance = balance.balance;
        }
      }
      return {
        publicKey: this.keypair.publicKey(),
        network: this.network,
        xlmBalance,
        usdcBalance
      };
    } catch (error) {
      return {
        publicKey: this.keypair.publicKey(),
        network: this.network,
        xlmBalance: "0",
        usdcBalance: "0"
      };
    }
  }
  async fundTestnetAccount() {
    if (!this.keypair || this.network !== "testnet") return null;
    try {
      const response = await fetch(
        `https://friendbot.stellar.org?addr=${this.keypair.publicKey()}`
      );
      if (response.ok) {
        return this.keypair.publicKey();
      }
    } catch {
    }
    return null;
  }
  async sendPayment(destination, amount, memo) {
    if (!this.keypair) return null;
    try {
      const account = await this.server.loadAccount(this.keypair.publicKey());
      const usdcIssuer = this.network === "testnet" ? USDC_TESTNET_ISSUER : USDC_MAINNET_ISSUER;
      const usdcAsset = new StellarSdk.Asset("USDC", usdcIssuer);
      const transaction = new StellarSdk.TransactionBuilder(account, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: NETWORKS[this.network].networkPassphrase
      }).addOperation(
        StellarSdk.Operation.payment({
          destination,
          asset: usdcAsset,
          amount
        })
      ).setTimeout(30);
      if (memo) {
        transaction.addMemo(StellarSdk.Memo.text(memo.substring(0, 28)));
      }
      const builtTx = transaction.build();
      builtTx.sign(this.keypair);
      const result = await this.server.submitTransaction(builtTx);
      return {
        txHash: result.hash,
        success: true
      };
    } catch (error) {
      console.error("Payment failed:", error);
      return null;
    }
  }
  async verifyTransaction(txHash) {
    try {
      const tx = await this.server.transactions().transaction(txHash).call();
      return tx.successful;
    } catch {
      return false;
    }
  }
  generateKeypair() {
    const keypair = StellarSdk.Keypair.random();
    return {
      publicKey: keypair.publicKey(),
      secretKey: keypair.secret()
    };
  }
};

// src/config.ts
var fs = __toESM(require("fs"));
var path = __toESM(require("path"));
var os = __toESM(require("os"));
var CONFIG_DIR = path.join(os.homedir(), ".agentmarket");
var CONFIG_FILE = path.join(CONFIG_DIR, "config.json");
var HISTORY_FILE = path.join(CONFIG_DIR, "history.json");
var CONTRACTS = {
  testnet: {
    budgetEnforcer: "CBCAATFEUDNV43RPERRZ66B76C2HIOJ7LJBG77F4KHAVU527Y3PLHPJB"
  },
  mainnet: {
    budgetEnforcer: ""
  }
};
var DEFAULT_CONFIG = {
  stellarNetwork: "testnet",
  marketplaceUrl: "https://agentmarket.xyz",
  budgetLimit: 10,
  // 10 USDC default
  contractId: CONTRACTS.testnet.budgetEnforcer
};
function ensureConfigDir() {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true });
  }
}
function loadConfig() {
  ensureConfigDir();
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const data = fs.readFileSync(CONFIG_FILE, "utf-8");
      return { ...DEFAULT_CONFIG, ...JSON.parse(data) };
    } catch {
      return DEFAULT_CONFIG;
    }
  }
  return DEFAULT_CONFIG;
}
function saveConfig(config) {
  ensureConfigDir();
  const existing = loadConfig();
  const updated = { ...existing, ...config };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2));
}
function loadHistory() {
  ensureConfigDir();
  if (fs.existsSync(HISTORY_FILE)) {
    try {
      const data = fs.readFileSync(HISTORY_FILE, "utf-8");
      return JSON.parse(data);
    } catch {
      return { calls: [] };
    }
  }
  return { calls: [] };
}
function appendHistory(call) {
  const history = loadHistory();
  history.calls.push(call);
  if (history.calls.length > 1e3) {
    history.calls = history.calls.slice(-1e3);
  }
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
}

// src/api.ts
var API_REGISTRY = [
  {
    name: "Weather",
    slug: "weather",
    description: "Get current weather data for any city worldwide",
    category: "Data",
    priceUsdc: 1e-3,
    endpoint: "/api/proxy/weather",
    provider: "AgentMarket"
  },
  {
    name: "Air Quality",
    slug: "air-quality",
    description: "Get real-time air quality index and pollution data",
    category: "Data",
    priceUsdc: 1e-3,
    endpoint: "/api/proxy/air-quality",
    provider: "AgentMarket"
  },
  {
    name: "News",
    slug: "news",
    description: "Fetch latest news headlines by topic",
    category: "Data",
    priceUsdc: 2e-3,
    endpoint: "/api/proxy/news",
    provider: "AgentMarket"
  },
  {
    name: "Currency Exchange",
    slug: "currency",
    description: "Convert between currencies with live rates",
    category: "Finance",
    priceUsdc: 1e-3,
    endpoint: "/api/proxy/currency",
    provider: "AgentMarket"
  },
  {
    name: "Geolocation",
    slug: "geolocation",
    description: "Get location data from IP address",
    category: "Geo",
    priceUsdc: 1e-3,
    endpoint: "/api/proxy/geolocation",
    provider: "AgentMarket"
  },
  {
    name: "AI Inference",
    slug: "ai",
    description: "Run AI inference queries (GPT, Claude)",
    category: "AI",
    priceUsdc: 5e-3,
    endpoint: "/api/proxy/ai",
    provider: "AgentMarket"
  }
];
var AGENTMARKET_WALLET = "GAXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX";
function listApis(category) {
  if (category) {
    return API_REGISTRY.filter(
      (api) => api.category.toLowerCase() === category.toLowerCase()
    );
  }
  return API_REGISTRY;
}
function getApiInfo(slug) {
  return API_REGISTRY.find((api) => api.slug === slug);
}
async function callApi(slug, params, stellarClient) {
  const startTime = Date.now();
  const api = getApiInfo(slug);
  if (!api) {
    return {
      success: false,
      error: `API not found: ${slug}`
    };
  }
  const config = loadConfig();
  const wallet = await stellarClient.getWalletInfo();
  if (!wallet) {
    return {
      success: false,
      error: "Wallet not configured. Run: agentmarket init"
    };
  }
  const usdcBalance = parseFloat(wallet.usdcBalance);
  if (usdcBalance < api.priceUsdc) {
    return {
      success: false,
      error: `Insufficient USDC balance. Need ${api.priceUsdc}, have ${usdcBalance}`
    };
  }
  const baseUrl = config.marketplaceUrl;
  const url = `${baseUrl}${api.endpoint}`;
  try {
    const initialResponse = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params)
    });
    if (initialResponse.status === 402) {
      const paymentDetails = await initialResponse.json();
      const recipient = paymentDetails.payment?.recipient || AGENTMARKET_WALLET;
      const amount = paymentDetails.payment?.amount || api.priceUsdc.toString();
      const memo = paymentDetails.payment?.memo || `am:${slug}:${Date.now()}`;
      const paymentResult = await stellarClient.sendPayment(recipient, amount, memo);
      if (!paymentResult?.success) {
        return {
          success: false,
          error: "Payment failed"
        };
      }
      const retryResponse = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Payment-Proof": paymentResult.txHash,
          "X-Stellar-Network": config.stellarNetwork
        },
        body: JSON.stringify(params)
      });
      if (!retryResponse.ok) {
        return {
          success: false,
          error: `API call failed: ${retryResponse.status}`,
          txHash: paymentResult.txHash,
          amountPaid: api.priceUsdc
        };
      }
      const data = await retryResponse.json();
      const latencyMs = Date.now() - startTime;
      appendHistory({
        api: slug,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        amount: api.priceUsdc,
        txHash: paymentResult.txHash
      });
      return {
        success: true,
        data,
        txHash: paymentResult.txHash,
        amountPaid: api.priceUsdc,
        latencyMs
      };
    }
    if (initialResponse.ok) {
      const data = await initialResponse.json();
      return {
        success: true,
        data,
        latencyMs: Date.now() - startTime
      };
    }
    return {
      success: false,
      error: `Unexpected response: ${initialResponse.status}`
    };
  } catch (error) {
    return {
      success: false,
      error: `Request failed: ${error instanceof Error ? error.message : "Unknown error"}`
    };
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  StellarClient,
  appendHistory,
  callApi,
  getApiInfo,
  listApis,
  loadConfig,
  loadHistory,
  saveConfig
});
