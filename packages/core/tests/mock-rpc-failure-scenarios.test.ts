/**
 * Tests for the unhappy-path mock utilities introduced in #43.
 *
 * Imports come directly from the source files (not the barrel index) so that
 * pre-existing TypeScript errors in errors.ts do not block compilation of
 * this suite.
 */
import { MockRpcEnvironment } from "../src/testing/MockRpcEnvironment";
import {
  FailureScenarios,
  RpcTimeoutError,
  MalformedResponseError,
  RejectedTransactionError,
  InvalidProofError,
} from "../src/testing/FailureScenarios";
import { ErrorAssertions } from "../src/testing/ErrorAssertions";

// ── FailureScenarios factory ──────────────────────────────────────────────────

describe("FailureScenarios", () => {
  describe("rpcTimeout", () => {
    it("returns an RpcTimeoutError", () => {
      expect(FailureScenarios.rpcTimeout()).toBeInstanceOf(RpcTimeoutError);
    });

    it("is an instance of Error", () => {
      expect(FailureScenarios.rpcTimeout()).toBeInstanceOf(Error);
    });

    it("uses the default timeout of 30 000 ms", () => {
      expect(FailureScenarios.rpcTimeout().timeoutMs).toBe(30000);
    });

    it("stores a custom timeout value", () => {
      expect(FailureScenarios.rpcTimeout(5000).timeoutMs).toBe(5000);
    });

    it("sets code to RPC_TIMEOUT", () => {
      expect(FailureScenarios.rpcTimeout().code).toBe("RPC_TIMEOUT");
    });

    it("includes the timeout in the message", () => {
      expect(FailureScenarios.rpcTimeout(8000).message).toContain("8000");
    });

    it("sets name to RpcTimeoutError", () => {
      expect(FailureScenarios.rpcTimeout().name).toBe("RpcTimeoutError");
    });
  });

  describe("malformedResponse", () => {
    it("returns a MalformedResponseError", () => {
      expect(FailureScenarios.malformedResponse()).toBeInstanceOf(MalformedResponseError);
    });

    it("is an instance of Error", () => {
      expect(FailureScenarios.malformedResponse()).toBeInstanceOf(Error);
    });

    it("sets code to MALFORMED_RESPONSE", () => {
      expect(FailureScenarios.malformedResponse().code).toBe("MALFORMED_RESPONSE");
    });

    it("sets name to MalformedResponseError", () => {
      expect(FailureScenarios.malformedResponse().name).toBe("MalformedResponseError");
    });

    it("includes optional details in the message", () => {
      const err = FailureScenarios.malformedResponse("missing 'result' field");
      expect(err.message).toContain("missing 'result' field");
      expect(err.details).toBe("missing 'result' field");
    });

    it("produces a valid message with no details", () => {
      expect(FailureScenarios.malformedResponse().message).toBeTruthy();
    });
  });

  describe("rejectedTransaction", () => {
    it("returns a RejectedTransactionError", () => {
      expect(FailureScenarios.rejectedTransaction()).toBeInstanceOf(RejectedTransactionError);
    });

    it("is an instance of Error", () => {
      expect(FailureScenarios.rejectedTransaction()).toBeInstanceOf(Error);
    });

    it("sets code to TRANSACTION_REJECTED", () => {
      expect(FailureScenarios.rejectedTransaction().code).toBe("TRANSACTION_REJECTED");
    });

    it("sets name to RejectedTransactionError", () => {
      expect(FailureScenarios.rejectedTransaction().name).toBe("RejectedTransactionError");
    });

    it("uses a default message when no reason is provided", () => {
      expect(FailureScenarios.rejectedTransaction().message).toBeTruthy();
    });

    it("uses the provided reason as the message", () => {
      const err = FailureScenarios.rejectedTransaction("insufficient sequence number");
      expect(err.message).toContain("insufficient sequence number");
    });

    it("stores an optional tx hash", () => {
      const err = FailureScenarios.rejectedTransaction(undefined, "0xabc123");
      expect(err.txHash).toBe("0xabc123");
    });
  });

  describe("invalidProof", () => {
    it("returns an InvalidProofError", () => {
      expect(FailureScenarios.invalidProof()).toBeInstanceOf(InvalidProofError);
    });

    it("is an instance of Error", () => {
      expect(FailureScenarios.invalidProof()).toBeInstanceOf(Error);
    });

    it("sets code to INVALID_PROOF", () => {
      expect(FailureScenarios.invalidProof().code).toBe("INVALID_PROOF");
    });

    it("sets name to InvalidProofError", () => {
      expect(FailureScenarios.invalidProof().name).toBe("InvalidProofError");
    });

    it("uses a default message when no reason is provided", () => {
      expect(FailureScenarios.invalidProof().message).toBeTruthy();
    });

    it("uses the provided reason as the message", () => {
      const err = FailureScenarios.invalidProof("pi_b coordinate mismatch");
      expect(err.message).toContain("pi_b coordinate mismatch");
    });
  });
});

// ── MockRpcEnvironment — failure scenarios ────────────────────────────────────

describe("MockRpcEnvironment — failure scenarios", () => {
  let rpc: MockRpcEnvironment;

  beforeEach(() => {
    rpc = new MockRpcEnvironment();
  });

  afterEach(() => {
    rpc.reset();
  });

  // Scenario 1: RPC timeout
  describe("simulateRpcTimeout", () => {
    it("throws RpcTimeoutError when the method is called", async () => {
      rpc.simulateRpcTimeout("deposit");
      await expect(rpc.call("deposit", 1000n)).rejects.toThrow(RpcTimeoutError);
    });

    it("uses the default timeout of 30 000 ms", async () => {
      rpc.simulateRpcTimeout("deposit");
      const err = await rpc.call("deposit").catch((e) => e);
      expect((err as RpcTimeoutError).timeoutMs).toBe(30000);
    });

    it("stores a custom timeout value in the error", async () => {
      rpc.simulateRpcTimeout("deposit", 5000);
      const err = await rpc.call("deposit").catch((e) => e);
      expect((err as RpcTimeoutError).timeoutMs).toBe(5000);
    });

    it("records the call even when it times out", async () => {
      rpc.simulateRpcTimeout("deposit");
      await rpc.call("deposit").catch(() => {});
      expect(rpc.wasCalled("deposit")).toBe(true);
      expect(rpc.getCallCount("deposit")).toBe(1);
    });
  });

  // Scenario 2: Malformed response
  describe("simulateMalformedResponse", () => {
    it("throws MalformedResponseError when the method is called", async () => {
      rpc.simulateMalformedResponse("getBalance");
      await expect(rpc.call("getBalance", "GADDR")).rejects.toThrow(MalformedResponseError);
    });

    it("includes optional details in the error", async () => {
      rpc.simulateMalformedResponse("getBalance", "unexpected null in 'result'");
      const err = await rpc.call("getBalance").catch((e) => e);
      expect((err as MalformedResponseError).details).toBe("unexpected null in 'result'");
    });

    it("records the call even on malformed response", async () => {
      rpc.simulateMalformedResponse("getBalance");
      await rpc.call("getBalance").catch(() => {});
      expect(rpc.wasCalled("getBalance")).toBe(true);
    });
  });

  // Scenario 3: Rejected transaction
  describe("simulateRejectedTransaction", () => {
    it("throws RejectedTransactionError when the method is called", async () => {
      rpc.simulateRejectedTransaction("deposit");
      await expect(rpc.call("deposit", 500n)).rejects.toThrow(RejectedTransactionError);
    });

    it("uses the provided rejection reason", async () => {
      rpc.simulateRejectedTransaction("deposit", "insufficient balance");
      const err = await rpc.call("deposit").catch((e) => e);
      expect((err as RejectedTransactionError).message).toContain("insufficient balance");
    });

    it("records the call even on rejection", async () => {
      rpc.simulateRejectedTransaction("deposit");
      await rpc.call("deposit").catch(() => {});
      expect(rpc.wasCalled("deposit")).toBe(true);
    });
  });

  // Scenario 4: Invalid proof
  describe("simulateInvalidProof", () => {
    it("throws InvalidProofError when the method is called", async () => {
      rpc.simulateInvalidProof("verifyPayroll");
      await expect(rpc.call("verifyPayroll", {})).rejects.toThrow(InvalidProofError);
    });

    it("uses the provided failure reason", async () => {
      rpc.simulateInvalidProof("verifyPayroll", "public inputs mismatch");
      const err = await rpc.call("verifyPayroll").catch((e) => e);
      expect((err as InvalidProofError).message).toContain("public inputs mismatch");
    });

    it("records the call even on invalid proof", async () => {
      rpc.simulateInvalidProof("verifyPayroll");
      await rpc.call("verifyPayroll").catch(() => {});
      expect(rpc.wasCalled("verifyPayroll")).toBe(true);
    });
  });
});

// ── MockRpcEnvironment — happy path and lifecycle ─────────────────────────────

describe("MockRpcEnvironment — happy path and lifecycle", () => {
  let rpc: MockRpcEnvironment;

  beforeEach(() => {
    rpc = new MockRpcEnvironment();
  });

  it("configureSuccess returns the configured value", async () => {
    rpc.configureSuccess("getBalance", 9999n);
    expect(await rpc.call("getBalance", "GADDR")).toBe(9999n);
  });

  it("returns undefined for unconfigured methods", async () => {
    expect(await rpc.call("unknownMethod")).toBeUndefined();
  });

  it("configureHandler delegates to a custom function", async () => {
    rpc.configureHandler("getBalance", (...args) => (args[0] === "GRICH" ? 10000n : 0n));
    expect(await rpc.call("getBalance", "GRICH")).toBe(10000n);
    expect(await rpc.call("getBalance", "GPOOR")).toBe(0n);
  });

  it("tracks call count across multiple invocations", async () => {
    rpc.configureSuccess("deposit", "tx_hash");
    await rpc.call("deposit", 100n);
    await rpc.call("deposit", 200n);
    expect(rpc.getCallCount("deposit")).toBe(2);
  });

  it("getCallHistory records args and timestamps", async () => {
    rpc.configureSuccess("deposit", "tx");
    const before = Date.now();
    await rpc.call("deposit", 100n);
    await rpc.call("deposit", 200n);
    const after = Date.now();

    const history = rpc.getCallHistory("deposit");
    expect(history).toHaveLength(2);
    expect(history[0].args).toEqual([100n]);
    expect(history[1].args).toEqual([200n]);
    expect(history[0].timestamp).toBeGreaterThanOrEqual(before);
    expect(history[1].timestamp).toBeLessThanOrEqual(after);
  });

  it("returns empty history for uncalled methods", () => {
    expect(rpc.getCallHistory("notCalled")).toEqual([]);
  });

  it("reset clears counts, history, and handlers", async () => {
    rpc.simulateRpcTimeout("deposit");
    await rpc.call("deposit").catch(() => {});
    rpc.reset();

    expect(rpc.getCallCount("deposit")).toBe(0);
    expect(rpc.getCallHistory("deposit")).toEqual([]);
    // After reset the slot is gone — unconfigured → resolves undefined
    expect(await rpc.call("deposit")).toBeUndefined();
  });

  it("supports fluent chaining of configure calls", async () => {
    rpc
      .simulateRpcTimeout("deposit")
      .configureSuccess("getBalance", 500n)
      .simulateInvalidProof("verifyPayroll");

    await expect(rpc.call("deposit")).rejects.toThrow(RpcTimeoutError);
    expect(await rpc.call("getBalance")).toBe(500n);
    await expect(rpc.call("verifyPayroll")).rejects.toThrow(InvalidProofError);
  });
});

// ── ErrorAssertions — type guards ─────────────────────────────────────────────

describe("ErrorAssertions — type guards", () => {
  it("isRpcTimeout returns true for RpcTimeoutError", () => {
    expect(ErrorAssertions.isRpcTimeout(new RpcTimeoutError())).toBe(true);
  });

  it("isRpcTimeout returns false for other errors", () => {
    expect(ErrorAssertions.isRpcTimeout(new Error("other"))).toBe(false);
    expect(ErrorAssertions.isRpcTimeout(new MalformedResponseError())).toBe(false);
  });

  it("isMalformedResponse returns true for MalformedResponseError", () => {
    expect(ErrorAssertions.isMalformedResponse(new MalformedResponseError())).toBe(true);
  });

  it("isMalformedResponse returns false for other errors", () => {
    expect(ErrorAssertions.isMalformedResponse(new RpcTimeoutError())).toBe(false);
  });

  it("isRejectedTransaction returns true for RejectedTransactionError", () => {
    expect(ErrorAssertions.isRejectedTransaction(new RejectedTransactionError())).toBe(true);
  });

  it("isRejectedTransaction returns false for other errors", () => {
    expect(ErrorAssertions.isRejectedTransaction(new InvalidProofError())).toBe(false);
  });

  it("isInvalidProof returns true for InvalidProofError", () => {
    expect(ErrorAssertions.isInvalidProof(new InvalidProofError())).toBe(true);
  });

  it("isInvalidProof returns false for other errors", () => {
    expect(ErrorAssertions.isInvalidProof(new Error("plain"))).toBe(false);
  });
});

// ── ErrorAssertions — async assertion helpers ─────────────────────────────────

describe("ErrorAssertions — async assertion helpers", () => {
  const reject = (err: Error) => Promise.reject(err);
  const resolve = () => Promise.resolve("ok");

  describe("expectRpcTimeout", () => {
    it("returns the typed error when the promise rejects with RpcTimeoutError", async () => {
      const err = await ErrorAssertions.expectRpcTimeout(reject(new RpcTimeoutError(8000)));
      expect(err).toBeInstanceOf(RpcTimeoutError);
      expect(err.timeoutMs).toBe(8000);
    });

    it("throws when the promise resolves", async () => {
      await expect(ErrorAssertions.expectRpcTimeout(resolve())).rejects.toThrow(
        "Expected RpcTimeoutError but the promise resolved"
      );
    });

    it("throws when the promise rejects with a different error", async () => {
      await expect(
        ErrorAssertions.expectRpcTimeout(reject(new InvalidProofError()))
      ).rejects.toThrow("Expected RpcTimeoutError");
    });
  });

  describe("expectMalformedResponse", () => {
    it("returns the typed error", async () => {
      const err = await ErrorAssertions.expectMalformedResponse(
        reject(new MalformedResponseError("bad field"))
      );
      expect(err).toBeInstanceOf(MalformedResponseError);
      expect(err.details).toBe("bad field");
    });

    it("throws when the promise resolves", async () => {
      await expect(ErrorAssertions.expectMalformedResponse(resolve())).rejects.toThrow(
        "Expected MalformedResponseError but the promise resolved"
      );
    });

    it("throws when the promise rejects with a different error", async () => {
      await expect(
        ErrorAssertions.expectMalformedResponse(reject(new RpcTimeoutError()))
      ).rejects.toThrow("Expected MalformedResponseError");
    });
  });

  describe("expectRejectedTransaction", () => {
    it("returns the typed error", async () => {
      const err = await ErrorAssertions.expectRejectedTransaction(
        reject(new RejectedTransactionError("bad seq", "0xabc"))
      );
      expect(err).toBeInstanceOf(RejectedTransactionError);
      expect(err.txHash).toBe("0xabc");
    });

    it("throws when the promise resolves", async () => {
      await expect(ErrorAssertions.expectRejectedTransaction(resolve())).rejects.toThrow(
        "Expected RejectedTransactionError but the promise resolved"
      );
    });

    it("throws when the promise rejects with a different error", async () => {
      await expect(
        ErrorAssertions.expectRejectedTransaction(reject(new MalformedResponseError()))
      ).rejects.toThrow("Expected RejectedTransactionError");
    });
  });

  describe("expectInvalidProof", () => {
    it("returns the typed error", async () => {
      const err = await ErrorAssertions.expectInvalidProof(
        reject(new InvalidProofError("pi_a bad"))
      );
      expect(err).toBeInstanceOf(InvalidProofError);
      expect(err.message).toContain("pi_a bad");
    });

    it("throws when the promise resolves", async () => {
      await expect(ErrorAssertions.expectInvalidProof(resolve())).rejects.toThrow(
        "Expected InvalidProofError but the promise resolved"
      );
    });

    it("throws when the promise rejects with a different error", async () => {
      await expect(
        ErrorAssertions.expectInvalidProof(reject(new RejectedTransactionError()))
      ).rejects.toThrow("Expected InvalidProofError");
    });
  });
});

// ── Integration: ErrorAssertions + MockRpcEnvironment ─────────────────────────

describe("ErrorAssertions + MockRpcEnvironment integration", () => {
  let rpc: MockRpcEnvironment;

  beforeEach(() => {
    rpc = new MockRpcEnvironment();
  });

  it("expectRpcTimeout works with MockRpcEnvironment.simulateRpcTimeout", async () => {
    rpc.simulateRpcTimeout("deposit", 3000);
    const err = await ErrorAssertions.expectRpcTimeout(rpc.call("deposit", 500n));
    expect(err.timeoutMs).toBe(3000);
  });

  it("expectMalformedResponse works with simulateMalformedResponse", async () => {
    rpc.simulateMalformedResponse("getBalance", "null result");
    const err = await ErrorAssertions.expectMalformedResponse(rpc.call("getBalance", "GADDR"));
    expect(err.details).toBe("null result");
  });

  it("expectRejectedTransaction works with simulateRejectedTransaction", async () => {
    rpc.simulateRejectedTransaction("deposit", "fee too low");
    const err = await ErrorAssertions.expectRejectedTransaction(rpc.call("deposit", 100n));
    expect(err.message).toContain("fee too low");
  });

  it("expectInvalidProof works with simulateInvalidProof", async () => {
    rpc.simulateInvalidProof("verifyPayroll", "witness mismatch");
    const err = await ErrorAssertions.expectInvalidProof(rpc.call("verifyPayroll", {}));
    expect(err.message).toContain("witness mismatch");
  });

  it("multiple failure scenarios can coexist in one environment", async () => {
    rpc
      .simulateRpcTimeout("depositA")
      .simulateMalformedResponse("depositB")
      .simulateRejectedTransaction("depositC")
      .simulateInvalidProof("verifyPayroll");

    await ErrorAssertions.expectRpcTimeout(rpc.call("depositA"));
    await ErrorAssertions.expectMalformedResponse(rpc.call("depositB"));
    await ErrorAssertions.expectRejectedTransaction(rpc.call("depositC"));
    await ErrorAssertions.expectInvalidProof(rpc.call("verifyPayroll"));
  });
});
