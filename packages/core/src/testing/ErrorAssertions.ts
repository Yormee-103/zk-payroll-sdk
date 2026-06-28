import {
  RpcTimeoutError,
  MalformedResponseError,
  RejectedTransactionError,
  InvalidProofError,
} from "./FailureScenarios";

/**
 * Assertion helpers for unhappy-path test flows.
 *
 * Each `expect*` method awaits a promise, asserts that it rejected with the
 * expected error type, and returns the typed error so callers can make
 * additional field-level assertions without explicit casts.
 *
 * @example
 * ```typescript
 * const err = await ErrorAssertions.expectRpcTimeout(contract.deposit(1000n));
 * expect(err.timeoutMs).toBe(5000);
 * ```
 */
export class ErrorAssertions {
  // ── Type guards ─────────────────────────────────────────────────────────────

  static isRpcTimeout(error: unknown): error is RpcTimeoutError {
    return error instanceof RpcTimeoutError;
  }

  static isMalformedResponse(error: unknown): error is MalformedResponseError {
    return error instanceof MalformedResponseError;
  }

  static isRejectedTransaction(error: unknown): error is RejectedTransactionError {
    return error instanceof RejectedTransactionError;
  }

  static isInvalidProof(error: unknown): error is InvalidProofError {
    return error instanceof InvalidProofError;
  }

  // ── Async assertion helpers ─────────────────────────────────────────────────

  private static async capture(promise: Promise<unknown>): Promise<unknown> {
    try {
      await promise;
      return null;
    } catch (e) {
      return e;
    }
  }

  private static describeError(e: unknown): string {
    return e instanceof Error ? `${e.constructor.name}: ${e.message}` : String(e);
  }

  /**
   * Asserts that the promise rejects with RpcTimeoutError.
   * Throws if the promise resolves or rejects with a different error type.
   */
  static async expectRpcTimeout(promise: Promise<unknown>): Promise<RpcTimeoutError> {
    const err = await ErrorAssertions.capture(promise);
    if (err === null) throw new Error("Expected RpcTimeoutError but the promise resolved");
    if (!ErrorAssertions.isRpcTimeout(err)) {
      throw new Error(`Expected RpcTimeoutError but got ${ErrorAssertions.describeError(err)}`);
    }
    return err;
  }

  /**
   * Asserts that the promise rejects with MalformedResponseError.
   */
  static async expectMalformedResponse(promise: Promise<unknown>): Promise<MalformedResponseError> {
    const err = await ErrorAssertions.capture(promise);
    if (err === null) throw new Error("Expected MalformedResponseError but the promise resolved");
    if (!ErrorAssertions.isMalformedResponse(err)) {
      throw new Error(
        `Expected MalformedResponseError but got ${ErrorAssertions.describeError(err)}`
      );
    }
    return err;
  }

  /**
   * Asserts that the promise rejects with RejectedTransactionError.
   */
  static async expectRejectedTransaction(
    promise: Promise<unknown>
  ): Promise<RejectedTransactionError> {
    const err = await ErrorAssertions.capture(promise);
    if (err === null)
      throw new Error("Expected RejectedTransactionError but the promise resolved");
    if (!ErrorAssertions.isRejectedTransaction(err)) {
      throw new Error(
        `Expected RejectedTransactionError but got ${ErrorAssertions.describeError(err)}`
      );
    }
    return err;
  }

  /**
   * Asserts that the promise rejects with InvalidProofError.
   */
  static async expectInvalidProof(promise: Promise<unknown>): Promise<InvalidProofError> {
    const err = await ErrorAssertions.capture(promise);
    if (err === null) throw new Error("Expected InvalidProofError but the promise resolved");
    if (!ErrorAssertions.isInvalidProof(err)) {
      throw new Error(`Expected InvalidProofError but got ${ErrorAssertions.describeError(err)}`);
    }
    return err;
  }
}
