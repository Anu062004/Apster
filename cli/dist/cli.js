#!/usr/bin/env node
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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

// src/cli.ts
var import_commander = require("commander");
var import_chalk = __toESM(require("chalk"));
var import_ora = __toESM(require("ora"));
var import_inquirer = __toESM(require("inquirer"));
var dotenv = __toESM(require("dotenv"));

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
function saveConfig(config2) {
  ensureConfigDir();
  const existing = loadConfig();
  const updated = { ...existing, ...config2 };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(updated, null, 2));
}
function getConfigPath() {
  return CONFIG_FILE;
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
    const config2 = NETWORKS[network];
    this.server = new StellarSdk.Horizon.Server(config2.horizonUrl);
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
  const config2 = loadConfig();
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
  const baseUrl = config2.marketplaceUrl;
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
          "X-Stellar-Network": config2.stellarNetwork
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

// src/cli.ts
dotenv.config();
var program = new import_commander.Command();
var banner = `
   _                    _   __  __            _        _   
  / \\   __ _  ___ _ __ | |_|  \\/  | __ _ _ __| | _____| |_ 
 / _ \\ / _\` |/ _ \\ '_ \\| __| |\\/| |/ _\` | '__| |/ / _ \\ __|
/ ___ \\ (_| |  __/ | | | |_| |  | | (_| | |  |   <  __/ |_ 
/_/   \\_\\__, |\\___|_| |_|\\__|_|  |_|\\__,_|_|  |_|\\_\\___|\\__|
       |___/                                                
`;
program.name("agentmarket").description("AgentMarket CLI - Payment IS Authentication").version("0.1.0").addHelpText("beforeAll", import_chalk.default.cyan(banner));
program.command("init").description("Initialize AgentMarket CLI with your wallet").option("-k, --key <secret>", "Stellar secret key").option("-n, --network <network>", "Stellar network (testnet/mainnet)", "testnet").option("--generate", "Generate a new Stellar keypair").action(async (options) => {
  console.log(import_chalk.default.cyan(banner));
  console.log(import_chalk.default.bold("\n\u{1F680} AgentMarket CLI Setup\n"));
  let secretKey = options.key;
  const network = options.network;
  const stellarClient = new StellarClient(network);
  if (options.generate) {
    const spinner = (0, import_ora.default)("Generating new Stellar keypair...").start();
    const keypair = stellarClient.generateKeypair();
    spinner.succeed("Keypair generated!");
    console.log("\n" + import_chalk.default.yellow("\u26A0\uFE0F  SAVE THIS INFORMATION SECURELY:\n"));
    console.log(import_chalk.default.bold("Public Key:  ") + import_chalk.default.green(keypair.publicKey));
    console.log(import_chalk.default.bold("Secret Key:  ") + import_chalk.default.red(keypair.secretKey));
    console.log("\n" + import_chalk.default.dim("Never share your secret key with anyone!"));
    secretKey = keypair.secretKey;
  }
  if (!secretKey) {
    const answers = await import_inquirer.default.prompt([
      {
        type: "password",
        name: "secretKey",
        message: "Enter your Stellar secret key (starts with S):",
        validate: (input) => input.startsWith("S") && input.length === 56 ? true : "Invalid secret key format"
      }
    ]);
    secretKey = answers.secretKey;
  }
  try {
    stellarClient.setSecretKey(secretKey);
    const publicKey = stellarClient.getPublicKey();
    if (!publicKey) {
      console.log(import_chalk.default.red("\u2717 Invalid secret key"));
      process.exit(1);
    }
    saveConfig({
      secretKey,
      publicKey,
      stellarNetwork: network
    });
    console.log(import_chalk.default.green("\n\u2713 Configuration saved!"));
    console.log(import_chalk.default.dim(`  Config file: ${getConfigPath()}`));
    console.log(import_chalk.default.bold(`  Public Key:  `) + publicKey);
    console.log(import_chalk.default.bold(`  Network:     `) + network);
    const spinner = (0, import_ora.default)("Checking wallet balance...").start();
    const wallet = await stellarClient.getWalletInfo();
    if (wallet) {
      spinner.succeed("Wallet connected!");
      console.log(import_chalk.default.bold(`  XLM Balance: `) + wallet.xlmBalance + " XLM");
      console.log(import_chalk.default.bold(`  USDC Balance:`) + wallet.usdcBalance + " USDC");
      if (parseFloat(wallet.xlmBalance) === 0 && network === "testnet") {
        console.log(import_chalk.default.yellow("\n\u26A0\uFE0F  Account not funded. Run: agentmarket fund"));
      }
    } else {
      spinner.warn("Account not found on network");
      if (network === "testnet") {
        console.log(import_chalk.default.yellow("Run: agentmarket fund"));
      }
    }
  } catch (error) {
    console.log(import_chalk.default.red("\u2717 Failed to initialize: " + (error instanceof Error ? error.message : "Unknown error")));
    process.exit(1);
  }
});
program.command("fund").description("Fund testnet account using Friendbot").action(async () => {
  const config2 = loadConfig();
  if (!config2.secretKey) {
    console.log(import_chalk.default.red("\u2717 Not initialized. Run: agentmarket init"));
    process.exit(1);
  }
  if (config2.stellarNetwork !== "testnet") {
    console.log(import_chalk.default.red("\u2717 Fund command only works on testnet"));
    process.exit(1);
  }
  const stellarClient = new StellarClient(config2.stellarNetwork);
  stellarClient.setSecretKey(config2.secretKey);
  const spinner = (0, import_ora.default)("Requesting testnet funds from Friendbot...").start();
  const result = await stellarClient.fundTestnetAccount();
  if (result) {
    spinner.succeed("Account funded!");
    const wallet = await stellarClient.getWalletInfo();
    if (wallet) {
      console.log(import_chalk.default.bold(`  XLM Balance: `) + wallet.xlmBalance + " XLM");
    }
    console.log(import_chalk.default.yellow("\n\u26A0\uFE0F  Note: You also need testnet USDC to make API calls."));
    console.log(import_chalk.default.dim("  Get testnet USDC from: https://laboratory.stellar.org"));
  } else {
    spinner.fail("Failed to fund account");
  }
});
program.command("balance").alias("bal").description("Check wallet balance").action(async () => {
  const config2 = loadConfig();
  if (!config2.secretKey) {
    console.log(import_chalk.default.red("\u2717 Not initialized. Run: agentmarket init"));
    process.exit(1);
  }
  const stellarClient = new StellarClient(config2.stellarNetwork);
  stellarClient.setSecretKey(config2.secretKey);
  const spinner = (0, import_ora.default)("Fetching balance...").start();
  const wallet = await stellarClient.getWalletInfo();
  if (wallet) {
    spinner.succeed("Balance retrieved");
    console.log("");
    console.log(import_chalk.default.bold("  Network:     ") + wallet.network);
    console.log(import_chalk.default.bold("  Address:     ") + wallet.publicKey);
    console.log(import_chalk.default.bold("  XLM:         ") + import_chalk.default.cyan(wallet.xlmBalance + " XLM"));
    console.log(import_chalk.default.bold("  USDC:        ") + import_chalk.default.green(wallet.usdcBalance + " USDC"));
  } else {
    spinner.fail("Failed to fetch balance");
  }
});
program.command("list").alias("ls").description("List available APIs").option("-c, --category <category>", "Filter by category (Data, Finance, Geo, AI)").action((options) => {
  const apis = listApis(options.category);
  console.log(import_chalk.default.bold("\n\u{1F4E1} Available APIs\n"));
  console.log(import_chalk.default.dim("\u2500".repeat(70)));
  if (apis.length === 0) {
    console.log(import_chalk.default.yellow("  No APIs found"));
    return;
  }
  const categories = /* @__PURE__ */ new Map();
  for (const api of apis) {
    const cat = api.category;
    if (!categories.has(cat)) {
      categories.set(cat, []);
    }
    categories.get(cat).push(api);
  }
  for (const [category, categoryApis] of categories) {
    console.log(import_chalk.default.bold.blue(`
  ${category}`));
    for (const api of categoryApis) {
      const price = import_chalk.default.green(`$${api.priceUsdc.toFixed(4)}`);
      console.log(`    ${import_chalk.default.bold(api.slug.padEnd(15))} ${price.padEnd(15)} ${import_chalk.default.dim(api.description)}`);
    }
  }
  console.log(import_chalk.default.dim("\n\u2500".repeat(70)));
  console.log(import_chalk.default.dim(`  ${apis.length} APIs available | Prices in USDC per call
`));
});
program.command("call <api>").description("Call an API with x402 payment").option("-p, --params <json>", "Parameters as JSON string").option("--city <city>", "City name (for weather/air-quality)").option("--topic <topic>", "Topic (for news)").option("--from <currency>", "Source currency (for currency)").option("--to <currency>", "Target currency (for currency)").option("--amount <amount>", "Amount to convert (for currency)").option("--ip <ip>", "IP address (for geolocation)").option("--prompt <prompt>", "Prompt (for ai)").option("--dry-run", "Show what would be called without making payment").action(async (apiSlug, options) => {
  const config2 = loadConfig();
  if (!config2.secretKey) {
    console.log(import_chalk.default.red("\u2717 Not initialized. Run: agentmarket init"));
    process.exit(1);
  }
  const api = getApiInfo(apiSlug);
  if (!api) {
    console.log(import_chalk.default.red(`\u2717 Unknown API: ${apiSlug}`));
    console.log(import_chalk.default.dim("  Run: agentmarket list"));
    process.exit(1);
  }
  let params = {};
  if (options.params) {
    try {
      params = JSON.parse(options.params);
    } catch {
      console.log(import_chalk.default.red("\u2717 Invalid JSON params"));
      process.exit(1);
    }
  } else {
    if (options.city) params.city = options.city;
    if (options.topic) params.topic = options.topic;
    if (options.from) params.from = options.from;
    if (options.to) params.to = options.to;
    if (options.amount) params.amount = parseFloat(options.amount);
    if (options.ip) params.ip = options.ip;
    if (options.prompt) params.prompt = options.prompt;
  }
  console.log(import_chalk.default.bold(`
\u{1F4E1} Calling ${api.name} API
`));
  console.log(import_chalk.default.dim(`  Endpoint: ${api.endpoint}`));
  console.log(import_chalk.default.dim(`  Price:    ${api.priceUsdc} USDC`));
  console.log(import_chalk.default.dim(`  Params:   ${JSON.stringify(params)}`));
  if (options.dryRun) {
    console.log(import_chalk.default.yellow("\n  [DRY RUN] No payment made"));
    return;
  }
  const stellarClient = new StellarClient(config2.stellarNetwork);
  stellarClient.setSecretKey(config2.secretKey);
  const spinner = (0, import_ora.default)("Making payment and calling API...").start();
  const result = await callApi(apiSlug, params, stellarClient);
  if (result.success) {
    spinner.succeed("API call successful!");
    if (result.txHash) {
      console.log(import_chalk.default.dim(`  Transaction: ${result.txHash}`));
      const explorerUrl = config2.stellarNetwork === "testnet" ? `https://stellar.expert/explorer/testnet/tx/${result.txHash}` : `https://stellar.expert/explorer/public/tx/${result.txHash}`;
      console.log(import_chalk.default.dim(`  Explorer:    ${explorerUrl}`));
    }
    if (result.amountPaid) {
      console.log(import_chalk.default.dim(`  Paid:        ${result.amountPaid} USDC`));
    }
    if (result.latencyMs) {
      console.log(import_chalk.default.dim(`  Latency:     ${result.latencyMs}ms`));
    }
    console.log(import_chalk.default.bold("\n\u{1F4E6} Response:\n"));
    console.log(JSON.stringify(result.data, null, 2));
  } else {
    spinner.fail("API call failed");
    console.log(import_chalk.default.red(`  Error: ${result.error}`));
    if (result.txHash) {
      console.log(import_chalk.default.yellow(`  Note: Payment was made (${result.txHash})`));
    }
  }
});
program.command("history").alias("hist").description("Show call history").option("-n, --limit <number>", "Number of entries to show", "20").action((options) => {
  const history = loadHistory();
  const limit = parseInt(options.limit, 10);
  const recent = history.calls.slice(-limit).reverse();
  console.log(import_chalk.default.bold("\n\u{1F4DC} Call History\n"));
  if (recent.length === 0) {
    console.log(import_chalk.default.dim("  No calls made yet"));
    return;
  }
  console.log(import_chalk.default.dim("  " + "Time".padEnd(20) + "API".padEnd(15) + "Amount".padEnd(12) + "Transaction"));
  console.log(import_chalk.default.dim("  " + "\u2500".repeat(70)));
  for (const call of recent) {
    const time = new Date(call.timestamp).toLocaleString();
    const amount = import_chalk.default.green(`$${call.amount.toFixed(4)}`);
    const txShort = call.txHash.substring(0, 16) + "...";
    console.log(`  ${time.padEnd(20)} ${call.api.padEnd(15)} ${amount.padEnd(12)} ${import_chalk.default.dim(txShort)}`);
  }
  const totalSpent = history.calls.reduce((sum, c) => sum + c.amount, 0);
  console.log(import_chalk.default.dim("  " + "\u2500".repeat(70)));
  console.log(import_chalk.default.bold(`  Total: ${history.calls.length} calls, ${import_chalk.default.green("$" + totalSpent.toFixed(4))} USDC spent`));
});
program.command("config").description("View or update configuration").option("--show", "Show current config").option("--network <network>", "Set network (testnet/mainnet)").option("--budget <amount>", "Set budget limit (USDC)").option("--marketplace <url>", "Set marketplace URL").action((options) => {
  const config2 = loadConfig();
  if (options.show || Object.keys(options).length === 1) {
    console.log(import_chalk.default.bold("\n\u2699\uFE0F  Configuration\n"));
    console.log(import_chalk.default.dim(`  Config file: ${getConfigPath()}`));
    console.log("");
    console.log(import_chalk.default.bold("  Network:     ") + config2.stellarNetwork);
    console.log(import_chalk.default.bold("  Budget:      ") + config2.budgetLimit + " USDC");
    console.log(import_chalk.default.bold("  Marketplace: ") + config2.marketplaceUrl);
    console.log(import_chalk.default.bold("  Public Key:  ") + (config2.publicKey || "Not set"));
    console.log(import_chalk.default.bold("  Secret Key:  ") + (config2.secretKey ? "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" : "Not set"));
    return;
  }
  const updates = {};
  if (options.network) {
    if (!["testnet", "mainnet"].includes(options.network)) {
      console.log(import_chalk.default.red("\u2717 Invalid network. Use testnet or mainnet"));
      process.exit(1);
    }
    updates.stellarNetwork = options.network;
  }
  if (options.budget) {
    updates.budgetLimit = parseFloat(options.budget);
  }
  if (options.marketplace) {
    updates.marketplaceUrl = options.marketplace;
  }
  saveConfig(updates);
  console.log(import_chalk.default.green("\u2713 Configuration updated"));
});
program.command("info <api>").description("Get detailed information about an API").action((apiSlug) => {
  const api = getApiInfo(apiSlug);
  if (!api) {
    console.log(import_chalk.default.red(`\u2717 Unknown API: ${apiSlug}`));
    console.log(import_chalk.default.dim("  Run: agentmarket list"));
    process.exit(1);
  }
  console.log(import_chalk.default.bold(`
\u{1F4E1} ${api.name}
`));
  console.log(import_chalk.default.dim("\u2500".repeat(50)));
  console.log("");
  console.log(import_chalk.default.bold("  Slug:        ") + api.slug);
  console.log(import_chalk.default.bold("  Description: ") + api.description);
  console.log(import_chalk.default.bold("  Category:    ") + api.category);
  console.log(import_chalk.default.bold("  Price:       ") + import_chalk.default.green(`$${api.priceUsdc.toFixed(4)} USDC`));
  console.log(import_chalk.default.bold("  Provider:    ") + api.provider);
  console.log(import_chalk.default.bold("  Endpoint:    ") + api.endpoint);
  console.log(import_chalk.default.bold("\n  Example:\n"));
  switch (api.slug) {
    case "weather":
      console.log(import_chalk.default.cyan('    agentmarket call weather --city "New York"'));
      break;
    case "air-quality":
      console.log(import_chalk.default.cyan('    agentmarket call air-quality --city "Delhi"'));
      break;
    case "news":
      console.log(import_chalk.default.cyan('    agentmarket call news --topic "technology"'));
      break;
    case "currency":
      console.log(import_chalk.default.cyan("    agentmarket call currency --from USD --to EUR --amount 100"));
      break;
    case "geolocation":
      console.log(import_chalk.default.cyan('    agentmarket call geolocation --ip "8.8.8.8"'));
      break;
    case "ai":
      console.log(import_chalk.default.cyan('    agentmarket call ai --prompt "Explain quantum computing"'));
      break;
    default:
      console.log(import_chalk.default.cyan(`    agentmarket call ${api.slug} -p '{"key": "value"}'`));
  }
});
program.parse();
if (!process.argv.slice(2).length) {
  console.log(import_chalk.default.cyan(banner));
  program.outputHelp();
}
