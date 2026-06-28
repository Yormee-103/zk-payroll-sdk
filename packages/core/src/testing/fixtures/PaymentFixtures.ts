import { PaymentParams, PaymentResult, PayrollRecord } from "../../types";
import { AccountFixtures } from "./AccountFixtures";

// Defined locally to avoid the payroll.ts → errors.ts import chain in test contexts.
interface Transaction {
  amount: bigint;
  [key: string]: unknown;
}

interface FilterCriteria {
  minAmount: bigint;
}

const FIXED_TX_HASH =
  "aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899";

/**
 * Builders for deterministic payroll input and result fixtures.
 *
 * All values are stable constants so that tests remain readable and repeatable.
 * Provide `overrides` to tailor a fixture for a specific scenario without
 * re-specifying every field.
 *
 * @example
 * ```typescript
 * // Happy path
 * const params = PaymentFixtures.standard();
 * await service.processPayment(params);
 *
 * // Invalid input — test validation
 * await expect(service.processPayment(PaymentFixtures.invalid.zeroAmount()))
 *   .rejects.toThrow();
 *
 * // Custom override
 * const bigTransfer = PaymentFixtures.standard({ amount: 50_000_000n });
 * ```
 */
export class PaymentFixtures {
  // ── Happy-path params ───────────────────────────────────────────────────────

  /** A typical payment from alice to bob for 1 XLM (1 000 000 stroops). */
  static standard(overrides?: Partial<PaymentParams>): PaymentParams {
    return {
      recipient: AccountFixtures.alice().publicKey,
      amount: 1_000_000n,
      asset: "native",
      ...overrides,
    };
  }

  /** Small transfer — useful for boundary and rounding tests. */
  static smallTransfer(overrides?: Partial<PaymentParams>): PaymentParams {
    return {
      recipient: AccountFixtures.bob().publicKey,
      amount: 100n,
      asset: "native",
      ...overrides,
    };
  }

  /** Large transfer — useful for overflow and high-value tests. */
  static largeTransfer(overrides?: Partial<PaymentParams>): PaymentParams {
    return {
      recipient: AccountFixtures.carol().publicKey,
      amount: 100_000_000n,
      asset: "native",
      ...overrides,
    };
  }

  /** Payment with a non-native asset (e.g. a Soroban token contract address). */
  static withAsset(asset: string, overrides?: Partial<PaymentParams>): PaymentParams {
    return {
      recipient: AccountFixtures.alice().publicKey,
      amount: 1_000_000n,
      asset,
      ...overrides,
    };
  }

  // ── PayrollRecord ────────────────────────────────────────────────────────────

  static record(overrides?: Partial<PayrollRecord>): PayrollRecord {
    return {
      id: "fixture-record-0001",
      recipient: AccountFixtures.alice().publicKey,
      amount: 1_000_000n,
      timestamp: 1_700_000_000_000,
      ...overrides,
    };
  }

  // ── PaymentResult ────────────────────────────────────────────────────────────

  static paymentResult(overrides?: Partial<PaymentResult>): PaymentResult {
    return {
      txHash: FIXED_TX_HASH,
      publicSignals: ["123456789", "987654321", "111111111"],
      ...overrides,
    };
  }

  // ── Transaction list ─────────────────────────────────────────────────────────

  /**
   * A stable list of four transactions with varied amounts.
   * Useful for testing `filterTransactions` and other list operations.
   */
  static transactions(): Transaction[] {
    return [
      { amount: 100n, id: "tx-fixture-001" },
      { amount: 500n, id: "tx-fixture-002" },
      { amount: 50n, id: "tx-fixture-003" },
      { amount: 250n, id: "tx-fixture-004" },
    ];
  }

  /**
   * Standard FilterCriteria fixture for transaction filtering tests.
   */
  static filterCriteria(overrides?: Partial<FilterCriteria>): FilterCriteria {
    return {
      minAmount: 150n,
      ...overrides,
    };
  }

  // ── Invalid inputs (for validation tests) ────────────────────────────────────

  /** Pre-built invalid PaymentParams values for testing input validation. */
  static readonly invalid = {
    emptyRecipient: (): PaymentParams => ({
      recipient: "",
      amount: 1_000_000n,
      asset: "native",
    }),

    whitespaceRecipient: (): PaymentParams => ({
      recipient: "   ",
      amount: 1_000_000n,
      asset: "native",
    }),

    zeroAmount: (): PaymentParams => ({
      recipient: AccountFixtures.alice().publicKey,
      amount: 0n,
      asset: "native",
    }),

    negativeAmount: (): PaymentParams => ({
      recipient: AccountFixtures.alice().publicKey,
      amount: -1n,
      asset: "native",
    }),

    emptyAsset: (): PaymentParams => ({
      recipient: AccountFixtures.alice().publicKey,
      amount: 1_000_000n,
      asset: "",
    }),

    whitespaceAsset: (): PaymentParams => ({
      recipient: AccountFixtures.alice().publicKey,
      amount: 1_000_000n,
      asset: "   ",
    }),
  };
}
