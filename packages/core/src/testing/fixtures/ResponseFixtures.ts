import { rpc, xdr } from "@stellar/stellar-sdk";

const FIXED_TX_HASH =
  "aabbccddeeff00112233445566778899aabbccddeeff00112233445566778899";

const FIXED_LEDGER = 12_345_678;

/** Minimal valid TransactionEvents — empty event arrays. */
const EMPTY_EVENTS: rpc.Api.TransactionEvents = {
  transactionEventsXdr: [] as xdr.TransactionEvent[],
  contractEventsXdr: [] as xdr.ContractEvent[][],
};

/** Fields required by GetAnyTransactionResponse. */
const BASE_FIELDS = {
  txHash: FIXED_TX_HASH,
  latestLedger: FIXED_LEDGER,
  latestLedgerCloseTime: 1_700_000_000,
  oldestLedger: FIXED_LEDGER - 100,
  oldestLedgerCloseTime: 1_699_000_000,
};

/**
 * Builders for deterministic Stellar Soroban RPC response fixtures.
 *
 * All fields use stable constants so assertions remain readable across runs.
 * Provide `overrides` to tailor any response for a specific scenario.
 *
 * @example
 * ```typescript
 * // Successful transaction
 * const success = ResponseFixtures.successfulTransaction();
 * mockServer.getTransaction.mockResolvedValue(success);
 *
 * // Failed transaction
 * const failed = ResponseFixtures.failedTransaction();
 *
 * // Not-found / pending
 * const pending = ResponseFixtures.notFoundTransaction();
 * ```
 */
export class ResponseFixtures {
  // ── GetTransactionResponse variants ─────────────────────────────────────────

  /**
   * A successful transaction response.
   * `returnValue` is a void XDR ScVal — override for contract-return tests.
   */
  static successfulTransaction(
    overrides?: Partial<rpc.Api.GetSuccessfulTransactionResponse>
  ): rpc.Api.GetSuccessfulTransactionResponse {
    return {
      ...BASE_FIELDS,
      status: rpc.Api.GetTransactionStatus.SUCCESS,
      ledger: FIXED_LEDGER,
      createdAt: 1_700_000_000,
      applicationOrder: 1,
      feeBump: false,
      envelopeXdr: undefined as unknown as xdr.TransactionEnvelope,
      resultXdr: undefined as unknown as xdr.TransactionResult,
      resultMetaXdr: undefined as unknown as xdr.TransactionMeta,
      returnValue: xdr.ScVal.scvVoid(),
      ...overrides,
      events: overrides?.events ?? EMPTY_EVENTS,
    } as rpc.Api.GetSuccessfulTransactionResponse;
  }

  /**
   * A failed on-chain transaction response.
   */
  static failedTransaction(
    overrides?: Partial<rpc.Api.GetFailedTransactionResponse>
  ): rpc.Api.GetFailedTransactionResponse {
    return {
      ...BASE_FIELDS,
      status: rpc.Api.GetTransactionStatus.FAILED,
      ledger: FIXED_LEDGER,
      createdAt: 1_700_000_000,
      applicationOrder: 1,
      feeBump: false,
      envelopeXdr: undefined as unknown as xdr.TransactionEnvelope,
      resultXdr: undefined as unknown as xdr.TransactionResult,
      resultMetaXdr: undefined as unknown as xdr.TransactionMeta,
      ...overrides,
      events: overrides?.events ?? EMPTY_EVENTS,
    } as rpc.Api.GetFailedTransactionResponse;
  }

  /**
   * A not-found (pending/missing) transaction response.
   * Represents a transaction that hasn't yet been confirmed by the network.
   */
  static notFoundTransaction(
    overrides?: Partial<rpc.Api.GetMissingTransactionResponse>
  ): rpc.Api.GetMissingTransactionResponse {
    return {
      ...BASE_FIELDS,
      status: rpc.Api.GetTransactionStatus.NOT_FOUND,
      ...overrides,
    };
  }

  // ── Convenience helpers ──────────────────────────────────────────────────────

  /**
   * The fixed transaction hash shared across all response fixtures.
   * Use this when asserting on the txHash field.
   */
  static get txHash(): string {
    return FIXED_TX_HASH;
  }

  /**
   * The fixed ledger number shared across all response fixtures.
   */
  static get ledger(): number {
    return FIXED_LEDGER;
  }
}
