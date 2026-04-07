import { NextRequest, NextResponse } from 'next/server';
import * as StellarSdk from '@stellar/stellar-sdk';

// Network configuration
const HORIZON_URL = 'https://horizon-testnet.stellar.org';
const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';

// USDC Asset on Stellar Testnet
const USDC_ASSET = new StellarSdk.Asset(
  'USDC',
  'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5'
);

// Provider wallet (receives payments)
const PROVIDER_WALLET = 'GC3BIP4AEPKE4XR3BKPYMFPX3T75MQB4QAQEA7XPISUPGQ4P6WRMH6SF';

function getDemoSecretKey() {
  const secretKey = process.env.DEMO_SECRET_KEY || process.env.STELLAR_SECRET_KEY;
  if (!secretKey) {
    throw new Error('Missing DEMO_SECRET_KEY or STELLAR_SECRET_KEY environment variable');
  }

  return secretKey;
}

interface PaymentRequest {
  api: string;
  amount: string;
  memo?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: PaymentRequest = await request.json();
    const { api, amount, memo } = body;

    if (!api || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields: api, amount' },
        { status: 400 }
      );
    }

    const server = new StellarSdk.Horizon.Server(HORIZON_URL);
    const keypair = StellarSdk.Keypair.fromSecret(getDemoSecretKey());
    const publicKey = keypair.publicKey();

    // Load account
    const account = await server.loadAccount(publicKey);

    // Build transaction
    const transaction = new StellarSdk.TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: NETWORK_PASSPHRASE,
    })
      .addOperation(
        StellarSdk.Operation.payment({
          destination: PROVIDER_WALLET,
          asset: USDC_ASSET,
          amount: amount,
        })
      )
      .addMemo(StellarSdk.Memo.text(memo || `agentmarket:${api}`))
      .setTimeout(30)
      .build();

    // Sign transaction
    transaction.sign(keypair);

    // Submit transaction
    const result = await server.submitTransaction(transaction);

    return NextResponse.json({
      success: true,
      txHash: result.hash,
      ledger: result.ledger,
      amount: amount,
      api: api,
      explorerUrl: `https://stellar.expert/explorer/testnet/tx/${result.hash}`,
    });
  } catch (error: unknown) {
    console.error('Payment error:', error);
    
    // Extract error details
    const errorMessage = error instanceof Error ? error.message : 'Payment failed';
    const errorDetails = error && typeof error === 'object' && 'response' in error 
      ? (error as { response?: { data?: { extras?: { result_codes?: unknown } } } }).response?.data?.extras?.result_codes 
      : undefined;

    return NextResponse.json(
      { 
        error: errorMessage, 
        details: errorDetails,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const server = new StellarSdk.Horizon.Server(HORIZON_URL);
    const keypair = StellarSdk.Keypair.fromSecret(getDemoSecretKey());
    const publicKey = keypair.publicKey();

    // Load account
    const account = await server.loadAccount(publicKey);

    // Get balances
    let xlm = '0';
    let usdc = '0';

    for (const balance of account.balances) {
      if (balance.asset_type === 'native') {
        xlm = balance.balance;
      } else if (
        balance.asset_type === 'credit_alphanum4' &&
        balance.asset_code === 'USDC'
      ) {
        usdc = balance.balance;
      }
    }

    return NextResponse.json({
      publicKey,
      xlm: parseFloat(xlm).toFixed(2),
      usdc: parseFloat(usdc).toFixed(4),
    });
  } catch (error: unknown) {
    console.error('Balance error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get balance' },
      { status: 500 }
    );
  }
}
