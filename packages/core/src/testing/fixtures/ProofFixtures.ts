import { ProofPayload, ProofGeneratorConfig } from "../../crypto/IProofGenerator";
import { AccountFixtures } from "./AccountFixtures";

/**
 * A fully deterministic, structurally valid Groth16 proof payload.
 * All field values are recognisable constants — easy to spot in logs.
 */
const FIXED_PROOF: ProofPayload = {
  proof: {
    pi_a: ["1111111111111111111", "2222222222222222222"],
    pi_b: [
      ["3333333333333333333", "4444444444444444444"],
      ["5555555555555555555", "6666666666666666666"],
    ],
    pi_c: ["7777777777777777777", "8888888888888888888"],
    protocol: "groth16",
    curve: "bn128",
  },
  publicSignals: ["111111111", "222222222", "333333333"],
};

/**
 * Commitment witness — the private inputs to the circuit.
 * Matches the field names expected by the ZK payroll circuit.
 */
export interface CommitmentWitness {
  recipient: string;
  amount: string;
  asset: string;
  nullifier: string;
  secret: string;
}

/**
 * Builders for deterministic ZK proof and circuit artifact fixtures.
 *
 * @example
 * ```typescript
 * // Use in a mock IProofGenerator
 * const mockGen: IProofGenerator = {
 *   generateProof: jest.fn().mockResolvedValue(ProofFixtures.validProof()),
 * };
 *
 * // Customise individual fields
 * const customProof = ProofFixtures.validProof({
 *   publicSignals: ["999", "888"],
 * });
 *
 * // Build circuit inputs
 * const witness = ProofFixtures.commitmentWitness({ amount: "5000000" });
 * ```
 */
export class ProofFixtures {
  // ── Proof payload ────────────────────────────────────────────────────────────

  /**
   * A structurally valid Groth16 proof payload with stable field values.
   * Accepts partial overrides at the top level.
   */
  static validProof(overrides?: Partial<ProofPayload>): ProofPayload {
    return {
      ...FIXED_PROOF,
      ...overrides,
      proof: {
        ...FIXED_PROOF.proof,
        ...(overrides?.proof ?? {}),
      },
    };
  }

  /**
   * A proof payload with deliberately inconsistent field values.
   * Use this to test verifier rejection paths.
   */
  static invalidProof(): ProofPayload {
    return {
      proof: {
        pi_a: ["0", "0"],
        pi_b: [
          ["0", "0"],
          ["0", "0"],
        ],
        pi_c: ["0", "0"],
        protocol: "groth16",
        curve: "bn128",
      },
      publicSignals: ["0"],
    };
  }

  // ── Witness / circuit inputs ─────────────────────────────────────────────────

  /**
   * Simple proof witness with stable string-encoded values.
   * Suitable for `IProofGenerator.generateProof()` call assertions.
   */
  static witness(overrides?: Record<string, unknown>): Record<string, unknown> {
    return {
      recipient: AccountFixtures.alice().publicKey,
      amount: "1000000",
      asset: "native",
      ...overrides,
    };
  }

  /**
   * Full ZK commitment witness including nullifier and secret.
   * Matches the private-input schema of the payroll circuit.
   */
  static commitmentWitness(overrides?: Partial<CommitmentWitness>): CommitmentWitness {
    return {
      recipient: AccountFixtures.alice().publicKey,
      amount: "1000000",
      asset: "native",
      nullifier: "fixture-nullifier-00000000000000000000000000000001",
      secret: "fixture-secret-000000000000000000000000000000001",
      ...overrides,
    };
  }

  // ── ProofGeneratorConfig ─────────────────────────────────────────────────────

  /**
   * Standard circuit artifact URLs and cache settings.
   * URLs are clearly fake so they never trigger real network requests.
   */
  static generatorConfig(overrides?: Partial<ProofGeneratorConfig>): ProofGeneratorConfig {
    return {
      wasmUrl: "https://fixtures.example.com/payroll_circuit.wasm",
      zkeyUrl: "https://fixtures.example.com/payroll_circuit.zkey",
      artifactCacheTTL: 86400,
      ...overrides,
    };
  }

  /**
   * `IProofGenerator`-compatible mock object pre-configured to return
   * `validProof()`. Drop this into `PayrollService` tests without any jest
   * boilerplate.
   */
  static mockGenerator(proof?: ProofPayload): { generateProof: () => Promise<ProofPayload> } {
    const resolved = proof ?? ProofFixtures.validProof();
    return { generateProof: () => Promise.resolve(resolved) };
  }
}
