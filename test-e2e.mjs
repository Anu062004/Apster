/**
 * End-to-End Test for AgentMarket
 * Tests SDK, CLI, and Contract integration
 */

import { StellarClient } from './agentmarket-sdk/dist/index.mjs';
import { CONTRACTS } from './agentmarket-sdk/dist/index.mjs';

const CONTRACT_ID = 'CBCAATFEUDNV43RPERRZ66B76C2HIOJ7LJBG77F4KHAVU527Y3PLHPJB';

function getTestSecretKey() {
  const secretKey = process.env.STELLAR_SECRET_KEY || process.env.AGENTMARKET_SECRET_KEY;
  if (!secretKey) {
    throw new Error('Missing STELLAR_SECRET_KEY or AGENTMARKET_SECRET_KEY environment variable');
  }

  return secretKey;
}

async function runTests() {
  console.log('\n🧪 AgentMarket End-to-End Tests\n');
  console.log('═'.repeat(50));
  
  let passed = 0;
  let failed = 0;

  // Test 1: Stellar Client Initialization
  console.log('\n1️⃣ Testing Stellar Client...');
  try {
    const stellar = new StellarClient('testnet', getTestSecretKey());
    console.log(`   ✅ Client initialized`);
    console.log(`   Public Key: ${stellar.publicKey}`);
    passed++;
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    failed++;
  }

  // Test 2: Balance Check
  console.log('\n2️⃣ Testing Balance Check...');
  try {
    const stellar = new StellarClient('testnet', getTestSecretKey());
    const balance = await stellar.getBalance();
    console.log(`   ✅ Balance retrieved`);
    console.log(`   XLM: ${balance.xlm}`);
    console.log(`   USDC: ${balance.usdc}`);
    passed++;
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    failed++;
  }

  // Test 3: Contract ID Configuration
  console.log('\n3️⃣ Testing Contract Configuration...');
  try {
    const testnetContract = CONTRACTS.testnet.budgetEnforcer;
    if (testnetContract === CONTRACT_ID) {
      console.log(`   ✅ Contract ID matches deployed contract`);
      console.log(`   Contract: ${testnetContract}`);
      passed++;
    } else {
      console.log(`   ❌ Contract ID mismatch`);
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    failed++;
  }

  // Test 4: Generate New Keypair
  console.log('\n4️⃣ Testing Keypair Generation...');
  try {
    const newKeypair = StellarClient.generateKeypair();
    console.log(`   ✅ New keypair generated`);
    console.log(`   Public: ${newKeypair.publicKey.slice(0, 10)}...`);
    console.log(`   Secret: ${newKeypair.secretKey.slice(0, 5)}...`);
    passed++;
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    failed++;
  }

  // Test 5: Explorer URL Generation
  console.log('\n5️⃣ Testing Explorer URL...');
  try {
    const stellar = new StellarClient('testnet');
    const txHash = 'abc123';
    const url = stellar.getExplorerUrl(txHash);
    if (url.includes('testnet') && url.includes(txHash)) {
      console.log(`   ✅ Explorer URL generated correctly`);
      console.log(`   URL: ${url}`);
      passed++;
    } else {
      console.log(`   ❌ Invalid URL format`);
      failed++;
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    failed++;
  }

  // Summary
  console.log('\n' + '═'.repeat(50));
  console.log(`\n📊 Test Results: ${passed} passed, ${failed} failed\n`);
  
  if (failed === 0) {
    console.log('✅ All tests passed!\n');
    console.log('📋 Summary:');
    console.log(`   - Stellar SDK: Working`);
    console.log(`   - Balance API: Connected`);
    console.log(`   - Contract: ${CONTRACT_ID}`);
    console.log(`   - Network: Testnet`);
    console.log(`\n🚀 Ready for production testing!\n`);
  } else {
    console.log('❌ Some tests failed. Check output above.\n');
    process.exit(1);
  }
}

runTests().catch(console.error);
