import { getFullnodeUrl, IotaClient } from '@iota/iota-sdk/client';
import { Ed25519Keypair } from '@iota/iota-sdk/keypairs/ed25519';
import { Transaction } from '@iota/iota-sdk/transactions';

// ============================================================================
// CONFIGURATION
// ============================================================================

const PACKAGE_ID = '0x277ad2c74499fbc0d10dfcb1c693d32a776fefda6b781aafb115713c7a3ef2dd';
const TRADE_REGISTRY_ID = '0x34cdfec787cf7a21cae9387bd3dbc4289584673a846724a17fb90c653de6279b';
const SCORE_REGISTRY_ID = '0x780ac1c6d2b13edcdbdda7471b3bcdc4f5ce176f3bff171fb7a1b715234698dd';
const CLOCK_ID = '0x6';

// Keypairs (exported from `iota keytool export`)
const EXPORTER_PRIVKEY = 'iotaprivkey1qq9h9m95yfpjxcu9jyar8vu43jdcaa3lvamkx43ak2t44qrgm84qv6dd0fy';
const IMPORTER_PRIVKEY = 'iotaprivkey1qqt82kudj8j64hfgqyu3ks258v3f337ecnsn2lx5ymvmg52zed5dvtf3ggf';

const EXPLORER_URL = 'https://explorer.iota.org';
const NETWORK = 'testnet';

// ============================================================================
// SETUP
// ============================================================================

const client = new IotaClient({ url: getFullnodeUrl('testnet') });
const exporterKeypair = Ed25519Keypair.fromSecretKey(EXPORTER_PRIVKEY);
const importerKeypair = Ed25519Keypair.fromSecretKey(IMPORTER_PRIVKEY);

const exporterAddr = exporterKeypair.getPublicKey().toIotaAddress();
const importerAddr = importerKeypair.getPublicKey().toIotaAddress();

// Test results tracker
const results: { step: string; status: 'PASS' | 'FAIL'; details: string }[] = [];
const objectIds: Record<string, string> = {};

function log(step: string, status: 'PASS' | 'FAIL', details: string) {
  results.push({ step, status, details });
  const icon = status === 'PASS' ? '\u2705' : '\u274c';
  console.log(`${icon} [${status}] ${step}: ${details}`);
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ============================================================================
// TEST STEPS
// ============================================================================

async function step1_setup() {
  console.log('\n--- Step 1: Setup ---');
  console.log(`Exporter address: ${exporterAddr}`);
  console.log(`Importer address: ${importerAddr}`);
  console.log(`Package ID: ${PACKAGE_ID}`);

  const exporterBalance = await client.getBalance({ owner: exporterAddr });
  const importerBalance = await client.getBalance({ owner: importerAddr });

  console.log(`Exporter balance: ${Number(exporterBalance.totalBalance) / 1_000_000_000} IOTA`);
  console.log(`Importer balance: ${Number(importerBalance.totalBalance) / 1_000_000_000} IOTA`);

  if (Number(exporterBalance.totalBalance) > 0 && Number(importerBalance.totalBalance) > 0) {
    log('Setup', 'PASS', 'Both addresses funded');
  } else {
    log('Setup', 'FAIL', 'One or both addresses have no funds');
  }
}

async function step2_registerExporter(): Promise<void> {
  console.log('\n--- Step 2: Register Entity A (Exporter, Kenya) ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::entity_registry::register_entity_and_transfer`,
    arguments: [
      tx.pure.string('Kenya Flowers Ltd'),
      tx.pure.string('LEI-KE-2024-001'),
      tx.pure.u8(0), // exporter
      tx.pure.string('KE'),
      tx.object(CLOCK_ID),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: exporterKeypair,
    transaction: tx,
    options: { showEffects: true, showObjectChanges: true, showEvents: true },
  });

  const created = result.objectChanges?.find(
    (c: any) => c.type === 'created' && c.objectType?.includes('EntityProfile'),
  ) as any;

  if (created) {
    objectIds['exporterProfile'] = created.objectId;
    log('Register Exporter', 'PASS', `EntityProfile: ${created.objectId}`);
  } else {
    log('Register Exporter', 'FAIL', 'No EntityProfile created');
  }
}

async function step3_registerImporter(): Promise<void> {
  console.log('\n--- Step 3: Register Entity B (Importer, Italy) ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::entity_registry::register_entity_and_transfer`,
    arguments: [
      tx.pure.string('Milan Imports SpA'),
      tx.pure.string('LEI-IT-2024-002'),
      tx.pure.u8(1), // importer
      tx.pure.string('IT'),
      tx.object(CLOCK_ID),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: importerKeypair,
    transaction: tx,
    options: { showEffects: true, showObjectChanges: true, showEvents: true },
  });

  const created = result.objectChanges?.find(
    (c: any) => c.type === 'created' && c.objectType?.includes('EntityProfile'),
  ) as any;

  if (created) {
    objectIds['importerProfile'] = created.objectId;
    log('Register Importer', 'PASS', `EntityProfile: ${created.objectId}`);
  } else {
    log('Register Importer', 'FAIL', 'No EntityProfile created');
  }
}

async function step4_initiateTrade(): Promise<void> {
  console.log('\n--- Step 4: Exporter initiates trade ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::trade_record::initiate_trade_shared`,
    arguments: [
      tx.object(TRADE_REGISTRY_ID),
      tx.pure.address(importerAddr),
      tx.pure.string('Fresh Cut Flowers'),
      tx.pure.u64(5000000), // $50,000 in cents
      tx.pure.string('sha256:abc123def456789'),
      tx.object(CLOCK_ID),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: exporterKeypair,
    transaction: tx,
    options: { showEffects: true, showObjectChanges: true, showEvents: true },
  });

  const created = result.objectChanges?.find(
    (c: any) => c.type === 'created' && c.objectType?.includes('TradeRecord'),
  ) as any;

  if (created) {
    objectIds['tradeRecord'] = created.objectId;
    // Verify status=0
    await sleep(2000);
    const obj = await client.getObject({ id: created.objectId, options: { showContent: true } });
    const fields = (obj.data?.content as any)?.fields;
    const status = Number(fields?.status);
    if (status === 0) {
      log('Initiate Trade', 'PASS', `TradeRecord: ${created.objectId}, status=0`);
    } else {
      log('Initiate Trade', 'FAIL', `Expected status=0, got ${status}`);
    }
  } else {
    log('Initiate Trade', 'FAIL', 'No TradeRecord created');
  }
}

async function step5_notarizeDocument(): Promise<void> {
  console.log('\n--- Step 5: Notarize document hash ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::notarization::notarize_and_transfer`,
    arguments: [
      tx.pure.string('sha256:abc123def456789'),
      tx.pure.string('invoice'),
      tx.pure.address(objectIds['tradeRecord']),
      tx.object(CLOCK_ID),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: exporterKeypair,
    transaction: tx,
    options: { showEffects: true, showObjectChanges: true, showEvents: true },
  });

  const created = result.objectChanges?.find(
    (c: any) => c.type === 'created' && c.objectType?.includes('NotarizedDocument'),
  ) as any;

  if (created) {
    objectIds['notarizedDoc'] = created.objectId;
    log('Notarize Document', 'PASS', `NotarizedDocument: ${created.objectId}`);
  } else {
    log('Notarize Document', 'FAIL', 'No NotarizedDocument created');
  }
}

async function step6_confirmPayment(): Promise<void> {
  console.log('\n--- Step 6: Importer confirms payment ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::trade_record::confirm_payment`,
    arguments: [
      tx.object(objectIds['tradeRecord']),
      tx.object(CLOCK_ID),
    ],
  });

  await client.signAndExecuteTransaction({
    signer: importerKeypair,
    transaction: tx,
    options: { showEffects: true },
  });

  await sleep(2000);
  const obj = await client.getObject({ id: objectIds['tradeRecord'], options: { showContent: true } });
  const fields = (obj.data?.content as any)?.fields;
  const status = Number(fields?.status);
  const paymentConfirmed = fields?.payment_confirmed;

  if (paymentConfirmed && status === 1) {
    log('Confirm Payment', 'PASS', `status=${status}, payment_confirmed=true`);
  } else {
    log('Confirm Payment', 'FAIL', `status=${status}, payment_confirmed=${paymentConfirmed}`);
  }
}

async function step7_confirmDelivery(): Promise<void> {
  console.log('\n--- Step 7: Exporter confirms delivery ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::trade_record::confirm_delivery`,
    arguments: [
      tx.object(objectIds['tradeRecord']),
      tx.object(CLOCK_ID),
    ],
  });

  await client.signAndExecuteTransaction({
    signer: exporterKeypair,
    transaction: tx,
    options: { showEffects: true },
  });

  await sleep(2000);
  const obj = await client.getObject({ id: objectIds['tradeRecord'], options: { showContent: true } });
  const fields = (obj.data?.content as any)?.fields;
  const goodsDelivered = fields?.goods_delivered;

  if (goodsDelivered) {
    log('Confirm Delivery', 'PASS', `goods_delivered=true`);
  } else {
    log('Confirm Delivery', 'FAIL', `goods_delivered=${goodsDelivered}`);
  }
}

async function step8_completeTrade(): Promise<void> {
  console.log('\n--- Step 8: Complete trade ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::trade_record::complete_trade`,
    arguments: [
      tx.object(objectIds['tradeRecord']),
      tx.object(TRADE_REGISTRY_ID),
      tx.object(CLOCK_ID),
    ],
  });

  await client.signAndExecuteTransaction({
    signer: exporterKeypair,
    transaction: tx,
    options: { showEffects: true },
  });

  await sleep(2000);
  const obj = await client.getObject({ id: objectIds['tradeRecord'], options: { showContent: true } });
  const fields = (obj.data?.content as any)?.fields;
  const status = Number(fields?.status);

  // Check registry counters
  const registry = await client.getObject({ id: TRADE_REGISTRY_ID, options: { showContent: true } });
  const regFields = (registry.data?.content as any)?.fields;
  const totalTrades = Number(regFields?.total_trades);
  const totalValue = Number(regFields?.total_value_usd);

  if (status === 3 && totalTrades > 0) {
    log('Complete Trade', 'PASS', `status=3, registry: trades=${totalTrades}, value=$${totalValue / 100}`);
  } else {
    log('Complete Trade', 'FAIL', `status=${status}, trades=${totalTrades}`);
  }
}

async function step9_mintTrustScore(): Promise<void> {
  console.log('\n--- Step 9: Compute and mint TrustScore for Exporter ---');
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::trust_score::compute_and_mint_score_and_transfer`,
    arguments: [
      tx.object(SCORE_REGISTRY_ID),
      tx.pure.address(exporterAddr),
      tx.pure.u64(1),         // trades_completed
      tx.pure.u64(5000000),   // total_volume ($50K in cents)
      tx.pure.u64(24),        // avg_completion_time_hours
      tx.pure.u64(0),         // dispute_rate_bps
      tx.pure.u64(1),         // total_trades
      tx.pure.string('attestation_e2e_test'),
      tx.object(CLOCK_ID),
    ],
  });

  const result = await client.signAndExecuteTransaction({
    signer: exporterKeypair,
    transaction: tx,
    options: { showEffects: true, showObjectChanges: true, showEvents: true },
  });

  const created = result.objectChanges?.find(
    (c: any) => c.type === 'created' && c.objectType?.includes('TrustScore'),
  ) as any;

  if (created) {
    objectIds['trustScore'] = created.objectId;
    log('Mint TrustScore', 'PASS', `TrustScore: ${created.objectId}`);
  } else {
    log('Mint TrustScore', 'FAIL', 'No TrustScore created');
  }
}

async function step10_verifyScore(): Promise<void> {
  console.log('\n--- Step 10: Verify score matches expected calculation ---');

  await sleep(2000);
  const obj = await client.getObject({ id: objectIds['trustScore'], options: { showContent: true } });
  const fields = (obj.data?.content as any)?.fields;
  const onChainScore = Number(fields?.score);

  // Expected: base=100, volume=50, speed=176, reliability=200 = 526
  const expectedScore = 526;

  if (onChainScore === expectedScore) {
    log('Verify Score', 'PASS', `On-chain score ${onChainScore} matches expected ${expectedScore}`);
  } else {
    log('Verify Score', 'FAIL', `On-chain score ${onChainScore}, expected ${expectedScore}`);
  }
}

async function step11_verifyTamperedDoc(): Promise<void> {
  console.log('\n--- Step 11: Verify tampered document hash returns false ---');

  const obj = await client.getObject({ id: objectIds['notarizedDoc'], options: { showContent: true } });
  const fields = (obj.data?.content as any)?.fields;
  const storedHash = fields?.doc_hash;
  const tamperedHash = 'sha256:TAMPERED_HASH_000';

  // Off-chain verification: compare stored hash with tampered hash
  const verifyCorrect = storedHash === 'sha256:abc123def456789';
  const verifyTampered = storedHash === tamperedHash;

  if (verifyCorrect && !verifyTampered) {
    log('Tamper Check', 'PASS', `Correct hash verified, tampered hash rejected`);
  } else {
    log('Tamper Check', 'FAIL', `verifyCorrect=${verifyCorrect}, verifyTampered=${verifyTampered}`);
  }
}

// ============================================================================
// MAIN
// ============================================================================

async function main() {
  console.log('='.repeat(60));
  console.log('  TESSERA E2E TEST — Verifiable Trade Reputation Protocol');
  console.log('='.repeat(60));

  try {
    await step1_setup();
    await step2_registerExporter();
    await sleep(2000);
    await step3_registerImporter();
    await sleep(2000);
    await step4_initiateTrade();
    await sleep(2000);
    await step5_notarizeDocument();
    await sleep(2000);
    await step6_confirmPayment();
    await sleep(2000);
    await step7_confirmDelivery();
    await sleep(2000);
    await step8_completeTrade();
    await sleep(2000);
    await step9_mintTrustScore();
    await sleep(2000);
    await step10_verifyScore();
    await step11_verifyTamperedDoc();
  } catch (err) {
    console.error('\nFATAL ERROR:', err);
  }

  // Print summary
  console.log('\n' + '='.repeat(60));
  console.log('  SUMMARY');
  console.log('='.repeat(60));

  console.log('\nObject IDs:');
  for (const [key, id] of Object.entries(objectIds)) {
    console.log(`  ${key}: ${id}`);
    console.log(`    Explorer: ${EXPLORER_URL}/object/${id}?network=${NETWORK}`);
  }

  console.log('\nTest Results:');
  let passed = 0;
  let failed = 0;
  for (const r of results) {
    const icon = r.status === 'PASS' ? '\u2705' : '\u274c';
    console.log(`  ${icon} ${r.step}: ${r.status} — ${r.details}`);
    if (r.status === 'PASS') passed++;
    else failed++;
  }

  console.log(`\nTotal: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
  console.log('='.repeat(60));

  if (failed > 0) process.exit(1);
}

main();
