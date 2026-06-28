import { createHash } from "crypto";
import { Keypair } from "@stellar/stellar-sdk";
import { ClientConfig } from "../../config";

/**
 * Deterministic Stellar account fixture.
 * All fields are derived from a stable seed so they never change across runs.
 */
export interface AccountFixture {
  /** Stellar public key (G…) */
  publicKey: string;
  /** Stellar secret key (S…) */
  secretKey: string;
  /** Live Keypair usable with any Stellar SDK call */
  keypair: Keypair;
}

function deriveKeypair(name: string): Keypair {
  const seed = createHash("sha256")
    .update(`zk-payroll-sdk-fixture-account:${name}`)
    .digest();
  return Keypair.fromRawEd25519Seed(seed);
}

function toFixture(kp: Keypair): AccountFixture {
  return { publicKey: kp.publicKey(), secretKey: kp.secret(), keypair: kp };
}

/**
 * Builders for deterministic Stellar account fixtures.
 *
 * Named accounts (alice, bob, carol) always produce the same keys. Arbitrary
 * names can be generated with `fromName()`. All keys are derived by hashing
 * the name with SHA-256 into a 32-byte Ed25519 seed — the result is stable
 * across machines, Node versions, and test runs.
 *
 * @example
 * ```typescript
 * const alice = AccountFixtures.alice();
 * const service = new PayrollService(wrapper, proofGen, alice.keypair);
 *
 * const carol = AccountFixtures.fromName("carol");
 * expect(carol.publicKey).toMatch(/^G/);
 * ```
 */
export class AccountFixtures {
  static alice(): AccountFixture {
    return toFixture(deriveKeypair("alice"));
  }

  static bob(): AccountFixture {
    return toFixture(deriveKeypair("bob"));
  }

  static carol(): AccountFixture {
    return toFixture(deriveKeypair("carol"));
  }

  /**
   * Generate a deterministic account fixture for any arbitrary name.
   * Calling `fromName("dave")` always returns the same keys.
   */
  static fromName(name: string): AccountFixture {
    return toFixture(deriveKeypair(name));
  }

  /**
   * Standard ClientConfig pointing at the Soroban testnet with a fixed
   * placeholder contract ID.
   */
  static clientConfig(overrides?: Partial<ClientConfig>): ClientConfig {
    return {
      networkUrl: "https://soroban-testnet.stellar.org",
      contractId: "CABC1TEST2CONTRACT3FIXTURE4PLACEHOLDER5XYZ6",
      ...overrides,
    };
  }
}
