/* eslint-disable no-console */
/**
 * Example: Testing Unhappy-Path Flows with the ZK Payroll SDK Mock Utilities
 *
 * This file shows recommended patterns for simulating and asserting on the four
 * core failure scenarios:
 *   1. RPC timeout
 *   2. Malformed RPC response
 *   3. Rejected transaction
 *   4. Invalid proof
 *
 * All utilities are imported from the sdk's testing module:
 *   MockRpcEnvironment   — lightweight mock with scenario configurators
 *   FailureScenarios     — factory for typed failure errors
 *   ErrorAssertions      — helpers that assert on specific error kinds
 *
 * None of these require a live Stellar network.
 */

import { MockRpcEnvironment } from "../../src/testing/MockRpcEnvironment";
import {
  FailureScenarios,
  RpcTimeoutError,
  MalformedResponseError,
  RejectedTransactionError,
  InvalidProofError,
} from "../../src/testing/FailureScenarios";
import { ErrorAssertions } from "../../src/testing/ErrorAssertions";

// ── Scenario 1: RPC timeout ───────────────────────────────────────────────────

/**
 * Simulates what happens when the Stellar RPC node does not respond in time.
 * Your SDK wrapper should propagate this as RpcTimeoutError so the calling
 * application can display a meaningful message and schedule a retry.
 */
async function example1_rpcTimeout(): Promise<void> {
  console.log("\n=== Scenario 1: RPC Timeout ===");

  const rpc = new MockRpcEnvironment();
  rpc.simulateRpcTimeout("deposit", 5000); // 5 s timeout

  try {
    await rpc.call("deposit", 1000n);
  } catch (error) {
    if (ErrorAssertions.isRpcTimeout(error)) {
      console.log(`✓ RpcTimeoutError caught — timeoutMs: ${error.timeoutMs}`);
      console.log(`  code: ${error.code}`);
    }
  }

  // Preferred pattern in a real test:
  //   const err = await ErrorAssertions.expectRpcTimeout(rpc.call("deposit", 1000n));
  //   expect(err.timeoutMs).toBe(5000);
}

// ── Scenario 2: Malformed RPC response ───────────────────────────────────────

/**
 * Simulates receiving garbled or structurally invalid data from the RPC node
 * (e.g. a truncated JSON body, a missing required field, or an unexpected type).
 * Integrators should verify their deserialization code handles this gracefully.
 */
async function example2_malformedResponse(): Promise<void> {
  console.log("\n=== Scenario 2: Malformed Response ===");

  const rpc = new MockRpcEnvironment();
  rpc.simulateMalformedResponse("getBalance", "missing 'result' field in RPC body");

  try {
    await rpc.call("getBalance", "GADDR");
  } catch (error) {
    if (ErrorAssertions.isMalformedResponse(error)) {
      console.log(`✓ MalformedResponseError caught — details: ${error.details}`);
      console.log(`  code: ${error.code}`);
    }
  }

  // Using ErrorAssertions in a test:
  //   const err = await ErrorAssertions.expectMalformedResponse(
  //     rpc.call("getBalance", "GADDR")
  //   );
  //   expect(err.details).toContain("missing 'result'");
}

// ── Scenario 3: Rejected transaction ─────────────────────────────────────────

/**
 * Simulates the network or contract refusing a submitted transaction.
 * Common causes: insufficient fee, bad sequence number, contract revert.
 * Integrators should surface the rejection reason to the end user.
 */
async function example3_rejectedTransaction(): Promise<void> {
  console.log("\n=== Scenario 3: Rejected Transaction ===");

  const rpc = new MockRpcEnvironment();
  rpc.simulateRejectedTransaction("deposit", "insufficient fee");

  try {
    await rpc.call("deposit", 500n);
  } catch (error) {
    if (ErrorAssertions.isRejectedTransaction(error)) {
      console.log(`✓ RejectedTransactionError caught — ${error.message}`);
      console.log(`  code: ${error.code}`);
    }
  }

  // Using ErrorAssertions in a test:
  //   const err = await ErrorAssertions.expectRejectedTransaction(rpc.call("deposit", 500n));
  //   expect(err.message).toContain("insufficient fee");
}

// ── Scenario 4: Invalid proof ─────────────────────────────────────────────────

/**
 * Simulates the ZK verifier (on-chain or local pre-check) rejecting a proof.
 * Common causes: wrong proving key, corrupted witness, truncated .zkey file.
 * Integrators should prompt the user to re-generate the proof rather than retry
 * the same one.
 */
async function example4_invalidProof(): Promise<void> {
  console.log("\n=== Scenario 4: Invalid Proof ===");

  const rpc = new MockRpcEnvironment();
  rpc.simulateInvalidProof("verifyPayroll", "public inputs mismatch");

  try {
    await rpc.call("verifyPayroll", { proof: "...", publicSignals: [] });
  } catch (error) {
    if (ErrorAssertions.isInvalidProof(error)) {
      console.log(`✓ InvalidProofError caught — ${error.message}`);
      console.log(`  code: ${error.code}`);
    }
  }

  // Using ErrorAssertions in a test:
  //   const err = await ErrorAssertions.expectInvalidProof(rpc.call("verifyPayroll", ...));
  //   expect(err.message).toContain("public inputs mismatch");
}

// ── Composing failure scenarios in a single environment ───────────────────────

/**
 * A single MockRpcEnvironment can hold independent configurations per method.
 * This lets you test an orchestration layer that calls multiple RPC methods,
 * each of which may fail for different reasons.
 */
async function example5_composedFailures(): Promise<void> {
  console.log("\n=== Scenario 5: Composed Failures ===");

  const rpc = new MockRpcEnvironment()
    .simulateRpcTimeout("fetchSequence", 10000)
    .simulateRejectedTransaction("submitDeposit", "bad sequence")
    .configureSuccess("getBalance", 42000n); // happy path for balance check

  // Balance lookup succeeds
  const balance = await rpc.call("getBalance", "GADDR");
  console.log(`✓ Balance: ${balance}`);

  // Sequence fetch times out
  try {
    await rpc.call("fetchSequence");
  } catch (err) {
    if (err instanceof RpcTimeoutError) {
      console.log(`✓ Sequence fetch timed out (${err.timeoutMs}ms) — schedule retry`);
    }
  }

  // Deposit is rejected
  try {
    await rpc.call("submitDeposit", 1000n);
  } catch (err) {
    if (err instanceof RejectedTransactionError) {
      console.log(`✓ Deposit rejected: ${err.message}`);
    }
  }
}

// ── Using FailureScenarios as standalone error factories ──────────────────────

/**
 * FailureScenarios can also be used outside MockRpcEnvironment — for example,
 * to throw pre-built errors from custom mock implementations or jest spies.
 */
async function example6_standaloneFactory(): Promise<void> {
  console.log("\n=== Scenario 6: Standalone FailureScenarios factory ===");

  // Build errors without any mock environment
  const timeout = FailureScenarios.rpcTimeout(15000);
  const malformed = FailureScenarios.malformedResponse("unexpected null");
  const rejected = FailureScenarios.rejectedTransaction("fee too low", "0xdeadbeef");
  const badProof = FailureScenarios.invalidProof("pi_c out of range");

  console.log(`timeout: ${timeout.name} (${timeout.timeoutMs}ms)`);
  console.log(`malformed: ${malformed.name} — ${malformed.details}`);
  console.log(`rejected: ${rejected.name}, txHash=${rejected.txHash}`);
  console.log(`badProof: ${badProof.name} — ${badProof.message}`);

  // All are proper Error instances
  console.log(
    `All are Error instances: ${[timeout, malformed, rejected, badProof].every((e) => e instanceof Error)}`
  );
}

// ── Run all examples ──────────────────────────────────────────────────────────

async function runExamples(): Promise<void> {
  console.log("ZK Payroll SDK — Unhappy-Path Mock Examples");
  console.log("============================================");

  try {
    await example1_rpcTimeout();
    await example2_malformedResponse();
    await example3_rejectedTransaction();
    await example4_invalidProof();
    await example5_composedFailures();
    await example6_standaloneFactory();

    console.log("\n✓ All unhappy-path examples completed successfully!");
  } catch (err) {
    console.error("\n✗ Error running examples:", err);
    throw err;
  }
}

// Run when executed directly
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const module: any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const require: any;

if (typeof require !== "undefined" && require.main === module) {
  runExamples().catch(console.error);
}

export {
  example1_rpcTimeout,
  example2_malformedResponse,
  example3_rejectedTransaction,
  example4_invalidProof,
  example5_composedFailures,
  example6_standaloneFactory,
  // Re-export the error classes for convenience in consumers
  RpcTimeoutError,
  MalformedResponseError,
  RejectedTransactionError,
  InvalidProofError,
};
