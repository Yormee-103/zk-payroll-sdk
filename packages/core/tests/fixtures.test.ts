import { AccountFixtures } from "../src/testing/fixtures/AccountFixtures";
import { PaymentFixtures } from "../src/testing/fixtures/PaymentFixtures";
import { ProofFixtures } from "../src/testing/fixtures/ProofFixtures";
import { ResponseFixtures } from "../src/testing/fixtures/ResponseFixtures";
import { rpc } from "@stellar/stellar-sdk";

// ── AccountFixtures ────────────────────────────────────────────────────────────

describe("AccountFixtures", () => {
  describe("named accounts", () => {
    it("alice returns a valid Stellar public key", () => {
      const alice = AccountFixtures.alice();
      expect(alice.publicKey).toMatch(/^G[A-Z2-7]{55}$/);
    });

    it("bob returns a valid Stellar public key", () => {
      const bob = AccountFixtures.bob();
      expect(bob.publicKey).toMatch(/^G[A-Z2-7]{55}$/);
    });

    it("carol returns a valid Stellar public key", () => {
      const carol = AccountFixtures.carol();
      expect(carol.publicKey).toMatch(/^G[A-Z2-7]{55}$/);
    });

    it("alice, bob, and carol have distinct keys", () => {
      const keys = [
        AccountFixtures.alice().publicKey,
        AccountFixtures.bob().publicKey,
        AccountFixtures.carol().publicKey,
      ];
      expect(new Set(keys).size).toBe(3);
    });

    it("alice secret key starts with S", () => {
      expect(AccountFixtures.alice().secretKey).toMatch(/^S/);
    });

    it("keypair can sign and verify", () => {
      const { keypair } = AccountFixtures.alice();
      const payload = Buffer.from("test-payload");
      const sig = keypair.sign(payload);
      expect(keypair.verify(payload, sig)).toBe(true);
    });
  });

  describe("determinism", () => {
    it("alice is identical across calls", () => {
      expect(AccountFixtures.alice().publicKey).toBe(
        AccountFixtures.alice().publicKey
      );
    });

    it("fromName produces the same key for the same name", () => {
      expect(AccountFixtures.fromName("dave").publicKey).toBe(
        AccountFixtures.fromName("dave").publicKey
      );
    });

    it("fromName produces different keys for different names", () => {
      expect(AccountFixtures.fromName("eve").publicKey).not.toBe(
        AccountFixtures.fromName("frank").publicKey
      );
    });

    it("fromName('alice') matches alice()", () => {
      expect(AccountFixtures.fromName("alice").publicKey).toBe(
        AccountFixtures.alice().publicKey
      );
    });
  });

  describe("clientConfig", () => {
    it("returns a default networkUrl", () => {
      const cfg = AccountFixtures.clientConfig();
      expect(cfg.networkUrl).toBeTruthy();
    });

    it("accepts overrides", () => {
      const cfg = AccountFixtures.clientConfig({ networkUrl: "https://custom" });
      expect(cfg.networkUrl).toBe("https://custom");
    });
  });
});

// ── PaymentFixtures ────────────────────────────────────────────────────────────

describe("PaymentFixtures", () => {
  describe("happy-path builders", () => {
    it("standard() returns valid PaymentParams", () => {
      const p = PaymentFixtures.standard();
      expect(p.recipient).toMatch(/^G/);
      expect(p.amount).toBe(1_000_000n);
      expect(p.asset).toBe("native");
    });

    it("smallTransfer() has amount 100n", () => {
      expect(PaymentFixtures.smallTransfer().amount).toBe(100n);
    });

    it("largeTransfer() has amount 100_000_000n", () => {
      expect(PaymentFixtures.largeTransfer().amount).toBe(100_000_000n);
    });

    it("withAsset() sets the given asset", () => {
      const p = PaymentFixtures.withAsset("USDC");
      expect(p.asset).toBe("USDC");
    });

    it("standard() accepts overrides", () => {
      const p = PaymentFixtures.standard({ amount: 9_999n });
      expect(p.amount).toBe(9_999n);
    });
  });

  describe("record and result builders", () => {
    it("record() has expected shape", () => {
      const r = PaymentFixtures.record();
      expect(r.id).toBeTruthy();
      expect(r.recipient).toMatch(/^G/);
      expect(typeof r.amount).toBe("bigint");
      expect(typeof r.timestamp).toBe("number");
    });

    it("record() accepts overrides", () => {
      const r = PaymentFixtures.record({ id: "custom-id" });
      expect(r.id).toBe("custom-id");
    });

    it("paymentResult() has txHash and publicSignals", () => {
      const res = PaymentFixtures.paymentResult();
      expect(res.txHash).toHaveLength(64);
      expect(res.publicSignals.length).toBeGreaterThan(0);
    });
  });

  describe("transactions and filterCriteria", () => {
    it("transactions() returns 4 items", () => {
      expect(PaymentFixtures.transactions()).toHaveLength(4);
    });

    it("transactions() have bigint amounts", () => {
      for (const tx of PaymentFixtures.transactions()) {
        expect(typeof tx.amount).toBe("bigint");
      }
    });

    it("filterCriteria() has minAmount", () => {
      expect(PaymentFixtures.filterCriteria().minAmount).toBeDefined();
    });

    it("filterCriteria() accepts overrides", () => {
      const f = PaymentFixtures.filterCriteria({ minAmount: 999n });
      expect(f.minAmount).toBe(999n);
    });
  });

  describe("invalid inputs", () => {
    it("invalid.emptyRecipient() has empty string recipient", () => {
      expect(PaymentFixtures.invalid.emptyRecipient().recipient).toBe("");
    });

    it("invalid.whitespaceRecipient() has whitespace-only recipient", () => {
      expect(PaymentFixtures.invalid.whitespaceRecipient().recipient.trim()).toBe("");
    });

    it("invalid.zeroAmount() has amount 0n", () => {
      expect(PaymentFixtures.invalid.zeroAmount().amount).toBe(0n);
    });

    it("invalid.negativeAmount() has negative amount", () => {
      expect(PaymentFixtures.invalid.negativeAmount().amount).toBeLessThan(0n);
    });

    it("invalid.emptyAsset() has empty string asset", () => {
      expect(PaymentFixtures.invalid.emptyAsset().asset).toBe("");
    });

    it("invalid.whitespaceAsset() has whitespace-only asset", () => {
      expect(PaymentFixtures.invalid.whitespaceAsset().asset.trim()).toBe("");
    });
  });
});

// ── ProofFixtures ──────────────────────────────────────────────────────────────

describe("ProofFixtures", () => {
  describe("validProof", () => {
    it("returns a structurally correct Groth16 proof", () => {
      const p = ProofFixtures.validProof();
      expect(p.proof.protocol).toBe("groth16");
      expect(p.proof.curve).toBe("bn128");
      expect(p.proof.pi_a).toHaveLength(2);
      expect(p.proof.pi_b).toHaveLength(2);
      expect(p.proof.pi_c).toHaveLength(2);
      expect(p.publicSignals.length).toBeGreaterThan(0);
    });

    it("accepts publicSignals overrides", () => {
      const p = ProofFixtures.validProof({ publicSignals: ["999"] });
      expect(p.publicSignals).toEqual(["999"]);
    });

    it("accepts nested proof overrides", () => {
      const p = ProofFixtures.validProof({ proof: { ...ProofFixtures.validProof().proof, curve: "bls12381" } });
      expect(p.proof.curve).toBe("bls12381");
    });

    it("is deterministic", () => {
      expect(ProofFixtures.validProof().proof.pi_a).toEqual(
        ProofFixtures.validProof().proof.pi_a
      );
    });
  });

  describe("invalidProof", () => {
    it("contains all-zero field elements", () => {
      const p = ProofFixtures.invalidProof();
      expect(p.proof.pi_a).toEqual(["0", "0"]);
      expect(p.proof.pi_c).toEqual(["0", "0"]);
      expect(p.publicSignals).toEqual(["0"]);
    });
  });

  describe("witness builders", () => {
    it("witness() has recipient, amount, asset", () => {
      const w = ProofFixtures.witness();
      expect(w.recipient).toMatch(/^G/);
      expect(w.amount).toBeDefined();
      expect(w.asset).toBe("native");
    });

    it("witness() accepts overrides", () => {
      const w = ProofFixtures.witness({ amount: "5000000" });
      expect(w.amount).toBe("5000000");
    });

    it("commitmentWitness() has nullifier and secret", () => {
      const w = ProofFixtures.commitmentWitness();
      expect(w.nullifier).toBeTruthy();
      expect(w.secret).toBeTruthy();
    });

    it("commitmentWitness() accepts overrides", () => {
      const w = ProofFixtures.commitmentWitness({ amount: "42" });
      expect(w.amount).toBe("42");
    });
  });

  describe("generatorConfig", () => {
    it("returns wasmUrl and zkeyUrl", () => {
      const cfg = ProofFixtures.generatorConfig();
      expect(cfg.wasmUrl).toBeTruthy();
      expect(cfg.zkeyUrl).toBeTruthy();
    });

    it("accepts overrides", () => {
      const cfg = ProofFixtures.generatorConfig({ wasmUrl: "https://custom/circuit.wasm" });
      expect(cfg.wasmUrl).toBe("https://custom/circuit.wasm");
    });
  });

  describe("mockGenerator", () => {
    it("resolves with validProof by default", async () => {
      const gen = ProofFixtures.mockGenerator();
      const proof = await gen.generateProof();
      expect(proof.proof.protocol).toBe("groth16");
    });

    it("resolves with provided proof", async () => {
      const custom = ProofFixtures.invalidProof();
      const gen = ProofFixtures.mockGenerator(custom);
      const proof = await gen.generateProof();
      expect(proof.publicSignals).toEqual(["0"]);
    });
  });
});

// ── ResponseFixtures ───────────────────────────────────────────────────────────

describe("ResponseFixtures", () => {
  it("txHash static getter returns a 64-char hex string", () => {
    expect(ResponseFixtures.txHash).toHaveLength(64);
    expect(ResponseFixtures.txHash).toMatch(/^[0-9a-f]+$/);
  });

  it("ledger static getter returns a positive integer", () => {
    expect(ResponseFixtures.ledger).toBeGreaterThan(0);
  });

  describe("successfulTransaction", () => {
    it("has SUCCESS status", () => {
      const r = ResponseFixtures.successfulTransaction();
      expect(r.status).toBe(rpc.Api.GetTransactionStatus.SUCCESS);
    });

    it("has expected txHash", () => {
      const r = ResponseFixtures.successfulTransaction();
      expect(r.txHash).toBe(ResponseFixtures.txHash);
    });

    it("has returnValue set", () => {
      const r = ResponseFixtures.successfulTransaction();
      expect(r.returnValue).toBeDefined();
    });

    it("has non-null events field", () => {
      const r = ResponseFixtures.successfulTransaction();
      expect(r.events).toBeDefined();
      expect(Array.isArray(r.events.transactionEventsXdr)).toBe(true);
    });

    it("accepts overrides", () => {
      const r = ResponseFixtures.successfulTransaction({ ledger: 9999 });
      expect(r.ledger).toBe(9999);
    });
  });

  describe("failedTransaction", () => {
    it("has FAILED status", () => {
      const r = ResponseFixtures.failedTransaction();
      expect(r.status).toBe(rpc.Api.GetTransactionStatus.FAILED);
    });

    it("has non-null events field", () => {
      const r = ResponseFixtures.failedTransaction();
      expect(r.events).toBeDefined();
    });

    it("accepts overrides", () => {
      const r = ResponseFixtures.failedTransaction({ ledger: 1234 });
      expect(r.ledger).toBe(1234);
    });
  });

  describe("notFoundTransaction", () => {
    it("has NOT_FOUND status", () => {
      const r = ResponseFixtures.notFoundTransaction();
      expect(r.status).toBe(rpc.Api.GetTransactionStatus.NOT_FOUND);
    });

    it("has expected txHash", () => {
      const r = ResponseFixtures.notFoundTransaction();
      expect(r.txHash).toBe(ResponseFixtures.txHash);
    });
  });
});
