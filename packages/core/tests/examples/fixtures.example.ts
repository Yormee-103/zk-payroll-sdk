/**
 * Fixture builder customisation patterns — worked examples.
 *
 * Demonstrates how to use the deterministic fixture builders in tests and
 * integration code. Each function is a standalone, runnable example.
 */

import { AccountFixtures } from "../../src/testing/fixtures/AccountFixtures";
import { PaymentFixtures } from "../../src/testing/fixtures/PaymentFixtures";
import { ProofFixtures } from "../../src/testing/fixtures/ProofFixtures";
import { ResponseFixtures } from "../../src/testing/fixtures/ResponseFixtures";
import { rpc } from "@stellar/stellar-sdk";

// ── AccountFixtures ────────────────────────────────────────────────────────────

/**
 * Named accounts are stable across every test run.
 * Use them as sender/recipient roles without coordinating key values.
 */
export function accountFixturesBasicUsage(): void {
  const alice = AccountFixtures.alice();
  const bob = AccountFixtures.bob();

  console.assert(alice.publicKey !== bob.publicKey, "alice and bob must differ");
  console.assert(alice.publicKey.startsWith("G"), "public keys start with G");
}

/**
 * fromName() generates additional deterministic accounts for parameterised
 * tests or data-driven scenarios.
 */
export function accountFixturesFromName(): void {
  const employee1 = AccountFixtures.fromName("employee-1");
  const employee2 = AccountFixtures.fromName("employee-2");

  // Same name → same key, every time.
  const again = AccountFixtures.fromName("employee-1");
  console.assert(employee1.publicKey === again.publicKey, "must be deterministic");
  console.assert(employee1.publicKey !== employee2.publicKey, "different names → different keys");
}

/**
 * clientConfig() wires up the SDK's ClientConfig for unit tests that need
 * a server URL and contract ID without hitting the network.
 */
export function accountFixturesClientConfig(): void {
  const cfg = AccountFixtures.clientConfig({
    contractId: "MY_CONTRACT_ID",
  });

  console.assert(cfg.networkUrl.length > 0, "networkUrl is always populated");
  console.assert(cfg.contractId === "MY_CONTRACT_ID", "override is applied");
}

// ── PaymentFixtures ────────────────────────────────────────────────────────────

/**
 * standard() gives a ready-to-use PaymentParams for happy-path assertions.
 * Override individual fields to test boundary conditions.
 */
export function paymentFixturesHappyPath(): void {
  const standard = PaymentFixtures.standard();
  const large = PaymentFixtures.largeTransfer({ asset: "USDC" });

  console.assert(standard.amount > 0n, "standard amount is positive");
  console.assert(large.asset === "USDC", "asset override is applied");
}

/**
 * invalid.* sub-namespace gives pre-built invalid inputs for validation tests.
 * No need to hand-craft edge cases inline.
 */
export function paymentFixturesInvalidInputs(): void {
  const cases = [
    PaymentFixtures.invalid.emptyRecipient(),
    PaymentFixtures.invalid.zeroAmount(),
    PaymentFixtures.invalid.negativeAmount(),
    PaymentFixtures.invalid.emptyAsset(),
  ];

  for (const params of cases) {
    // In a real test you'd call your service and expect a throw:
    // await expect(service.processPayment(params)).rejects.toThrow();
    console.assert(params !== undefined, "invalid fixture must be defined");
  }
}

/**
 * transactions() and filterCriteria() work together for list-operation tests.
 */
export function paymentFixturesFilterScenario(): void {
  const txs = PaymentFixtures.transactions(); // 4 items with varied amounts
  const criteria = PaymentFixtures.filterCriteria({ minAmount: 200n });

  const filtered = txs.filter((tx) => tx.amount >= criteria.minAmount);
  console.assert(filtered.length === 2, "expect 2 transactions above 200n");
}

// ── ProofFixtures ──────────────────────────────────────────────────────────────

/**
 * validProof() can be dropped into any mock that needs a ProofPayload.
 */
export function proofFixturesAsyncMock(): void {
  const mockGenerator = ProofFixtures.mockGenerator();

  // In a real test you'd inject mockGenerator as IProofGenerator:
  // const service = new PayrollService(wrapper, mockGenerator, signer);
  console.assert(typeof mockGenerator.generateProof === "function");
}

/**
 * commitmentWitness() builds the full private inputs to the ZK circuit.
 * Override fields to model different payment scenarios.
 */
export function proofFixturesCircuitInputs(): void {
  const defaultWitness = ProofFixtures.commitmentWitness();
  const customWitness = ProofFixtures.commitmentWitness({
    amount: "5000000",
    recipient: AccountFixtures.bob().publicKey,
  });

  console.assert(defaultWitness.nullifier.length > 0, "nullifier is populated");
  console.assert(customWitness.amount === "5000000", "amount override applied");
  console.assert(
    customWitness.recipient === AccountFixtures.bob().publicKey,
    "recipient override applied"
  );
}

/**
 * invalidProof() is useful for testing verifier rejection paths.
 */
export function proofFixturesInvalidProof(): void {
  const invalid = ProofFixtures.invalidProof();
  const mockRejecting = { generateProof: () => Promise.resolve(invalid) };

  // In a real test:
  // mockServer.verifyProof.mockRejectedValue(new Error("invalid proof"));
  console.assert(invalid.proof.pi_a[0] === "0", "pi_a is all-zero");
}

// ── ResponseFixtures ───────────────────────────────────────────────────────────

/**
 * RPC response fixtures let you stub getTransaction() without constructing
 * XDR objects by hand.
 */
export function responseFixturesPollingSimulation(): void {
  // Simulate: first two polls return NOT_FOUND, third returns SUCCESS
  const responses: rpc.Api.GetTransactionResponse[] = [
    ResponseFixtures.notFoundTransaction(),
    ResponseFixtures.notFoundTransaction(),
    ResponseFixtures.successfulTransaction(),
  ];

  let pollCount = 0;
  const mockGetTransaction = (): rpc.Api.GetTransactionResponse => {
    return responses[Math.min(pollCount++, responses.length - 1)];
  };

  const r1 = mockGetTransaction();
  const r2 = mockGetTransaction();
  const r3 = mockGetTransaction();

  console.assert(r1.status === rpc.Api.GetTransactionStatus.NOT_FOUND);
  console.assert(r2.status === rpc.Api.GetTransactionStatus.NOT_FOUND);
  console.assert(r3.status === rpc.Api.GetTransactionStatus.SUCCESS);
}

/**
 * failedTransaction() covers on-chain rejection scenarios — the transaction
 * was submitted but the contract rejected it.
 */
export function responseFixturesFailurePath(): void {
  const failed = ResponseFixtures.failedTransaction({ ledger: 99999 });

  console.assert(failed.status === rpc.Api.GetTransactionStatus.FAILED);
  console.assert(failed.ledger === 99999, "ledger override applied");
  console.assert(failed.txHash === ResponseFixtures.txHash, "txHash is stable");
}
