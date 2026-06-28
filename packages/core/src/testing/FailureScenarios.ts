// ── Typed failure error classes ───────────────────────────────────────────────

/**
 * Thrown when an RPC call does not receive a response within the allowed window.
 */
export class RpcTimeoutError extends Error {
  readonly code = "RPC_TIMEOUT" as const;

  constructor(public readonly timeoutMs: number = 30000) {
    super(`RPC request timed out after ${timeoutMs}ms`);
    this.name = "RpcTimeoutError";
  }
}

/**
 * Thrown when the RPC layer returns data that cannot be parsed or is structurally
 * invalid (e.g. missing required fields, wrong encoding).
 */
export class MalformedResponseError extends Error {
  readonly code = "MALFORMED_RESPONSE" as const;

  constructor(public readonly details?: string) {
    super(`Malformed RPC response${details ? `: ${details}` : ""}`);
    this.name = "MalformedResponseError";
  }
}

/**
 * Thrown when the network or contract refuses to accept a submitted transaction.
 */
export class RejectedTransactionError extends Error {
  readonly code = "TRANSACTION_REJECTED" as const;

  constructor(
    reason?: string,
    public readonly txHash?: string
  ) {
    super(reason ?? "Transaction rejected by the network");
    this.name = "RejectedTransactionError";
  }
}

/**
 * Thrown when the on-chain verifier or local pre-check determines that a submitted
 * proof is invalid or structurally malformed.
 */
export class InvalidProofError extends Error {
  readonly code = "INVALID_PROOF" as const;

  constructor(reason?: string) {
    super(reason ?? "Proof verification failed: invalid or malformed proof");
    this.name = "InvalidProofError";
  }
}

// ── Factory ───────────────────────────────────────────────────────────────────

/**
 * Static factory for the four core SDK failure scenarios.
 * Pass the returned error to ExpectationBuilder.toFail() or MockRpcEnvironment
 * to configure unhappy-path fixtures.
 *
 * @example
 * ```typescript
 * mockEnv.simulateRpcTimeout("deposit");
 * // or via ExpectationBuilder:
 * mockEnv.expectInvoke("deposit").toTimeOut(5000);
 * ```
 */
export class FailureScenarios {
  static rpcTimeout(timeoutMs = 30000): RpcTimeoutError {
    return new RpcTimeoutError(timeoutMs);
  }

  static malformedResponse(details?: string): MalformedResponseError {
    return new MalformedResponseError(details);
  }

  static rejectedTransaction(reason?: string, txHash?: string): RejectedTransactionError {
    return new RejectedTransactionError(reason, txHash);
  }

  static invalidProof(reason?: string): InvalidProofError {
    return new InvalidProofError(reason);
  }
}
