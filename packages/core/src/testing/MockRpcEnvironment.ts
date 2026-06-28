import { FailureScenarios } from "./FailureScenarios";

type CallRecord = { args: unknown[]; timestamp: number };
type Handler = (...args: unknown[]) => unknown;

/**
 * Lightweight mock for simulating RPC and proof-layer failure scenarios without
 * a live Stellar network. Companion to MockContractEnvironment — use this class
 * when you need precise control over unhappy-path behaviour.
 *
 * Each `simulate*` method configures a named slot that `call()` dispatches into.
 * Slots are independent, so multiple methods can be configured in a single
 * environment instance.
 *
 * @example
 * ```typescript
 * const rpc = new MockRpcEnvironment();
 * rpc.simulateRpcTimeout("deposit", 5000);
 * rpc.configureSuccess("getBalance", 1000n);
 *
 * // In your test:
 * await expect(rpc.call("deposit", 500n)).rejects.toThrow(RpcTimeoutError);
 * expect(await rpc.call("getBalance", "GADDR")).toBe(1000n);
 * expect(rpc.wasCalled("deposit")).toBe(true);
 * ```
 */
export class MockRpcEnvironment {
  private handlers = new Map<string, Handler>();
  private callCounts = new Map<string, number>();
  private callHistories = new Map<string, CallRecord[]>();

  // ── Failure scenario configurators ─────────────────────────────────────────

  /**
   * Configure a method to throw RpcTimeoutError when called.
   * @param methodName - The contract or RPC method name to stub
   * @param timeoutMs - Timeout value embedded in the error (default 30 000 ms)
   */
  simulateRpcTimeout(methodName: string, timeoutMs = 30000): this {
    this.handlers.set(methodName, () => {
      throw FailureScenarios.rpcTimeout(timeoutMs);
    });
    return this;
  }

  /**
   * Configure a method to throw MalformedResponseError when called.
   * @param methodName - The method name to stub
   * @param details - Optional description of what was malformed
   */
  simulateMalformedResponse(methodName: string, details?: string): this {
    this.handlers.set(methodName, () => {
      throw FailureScenarios.malformedResponse(details);
    });
    return this;
  }

  /**
   * Configure a method to throw RejectedTransactionError when called.
   * @param methodName - The method name to stub
   * @param reason - Human-readable rejection reason
   */
  simulateRejectedTransaction(methodName: string, reason?: string): this {
    this.handlers.set(methodName, () => {
      throw FailureScenarios.rejectedTransaction(reason);
    });
    return this;
  }

  /**
   * Configure a method to throw InvalidProofError when called.
   * @param methodName - The method name to stub
   * @param reason - Human-readable description of the proof failure
   */
  simulateInvalidProof(methodName: string, reason?: string): this {
    this.handlers.set(methodName, () => {
      throw FailureScenarios.invalidProof(reason);
    });
    return this;
  }

  // ── Success configurator ────────────────────────────────────────────────────

  /**
   * Configure a method to return a value (happy path).
   * @param methodName - The method name to stub
   * @param value - Value to resolve with (default undefined)
   */
  configureSuccess(methodName: string, value?: unknown): this {
    this.handlers.set(methodName, () => value);
    return this;
  }

  /**
   * Configure a method with a custom handler function.
   * @param methodName - The method name to stub
   * @param handler - Called with the same args as `call()`
   */
  configureHandler(methodName: string, handler: Handler): this {
    this.handlers.set(methodName, handler);
    return this;
  }

  // ── Dispatch ────────────────────────────────────────────────────────────────

  /**
   * Dispatch a call to the configured handler for the named method.
   * Records the call regardless of success or failure.
   */
  async call(methodName: string, ...args: unknown[]): Promise<unknown> {
    this.callCounts.set(methodName, (this.callCounts.get(methodName) ?? 0) + 1);
    const history = this.callHistories.get(methodName) ?? [];
    history.push({ args, timestamp: Date.now() });
    this.callHistories.set(methodName, history);

    const handler = this.handlers.get(methodName);
    if (!handler) return undefined;
    return handler(...args);
  }

  // ── Inspection ──────────────────────────────────────────────────────────────

  getCallCount(methodName: string): number {
    return this.callCounts.get(methodName) ?? 0;
  }

  wasCalled(methodName: string): boolean {
    return this.getCallCount(methodName) > 0;
  }

  getCallHistory(methodName: string): CallRecord[] {
    return this.callHistories.get(methodName) ?? [];
  }

  // ── Lifecycle ───────────────────────────────────────────────────────────────

  reset(): this {
    this.handlers.clear();
    this.callCounts.clear();
    this.callHistories.clear();
    return this;
  }
}
