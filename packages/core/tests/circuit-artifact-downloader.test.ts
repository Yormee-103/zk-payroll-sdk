import { createHash } from "crypto";
import axios from "axios";
import { CircuitArtifactDownloader } from "../src/crypto/CircuitArtifactDownloader";
import { ArtifactChecksumError } from "../src/crypto/ArtifactChecksumError";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

// ── helpers ──────────────────────────────────────────────────────────────────

function sha256hex(data: ArrayBuffer): string {
  return createHash("sha256").update(Buffer.from(data)).digest("hex");
}

function makeBuffer(size: number, fill = 0xab): ArrayBuffer {
  return new Uint8Array(size).fill(fill).buffer;
}

// ── CircuitArtifactDownloader ─────────────────────────────────────────────────

describe("CircuitArtifactDownloader", () => {
  const url = "https://example.com/circuit.wasm";
  const data = makeBuffer(64);
  const correctChecksum = sha256hex(data);

  beforeEach(() => {
    jest.clearAllMocks();
    mockedAxios.get.mockResolvedValue({ data });
  });

  describe("download — no checksum", () => {
    it("returns the artifact buffer", async () => {
      const result = await CircuitArtifactDownloader.download(url);
      expect(result).toBe(data);
    });

    it("calls axios with responseType arraybuffer", async () => {
      await CircuitArtifactDownloader.download(url);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        url,
        expect.objectContaining({ responseType: "arraybuffer" })
      );
    });

    it("uses the default timeout of 30000 ms", async () => {
      await CircuitArtifactDownloader.download(url);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        url,
        expect.objectContaining({ timeout: 30000 })
      );
    });

    it("forwards a custom timeout to axios", async () => {
      await CircuitArtifactDownloader.download(url, { timeoutMs: 5000 });
      expect(mockedAxios.get).toHaveBeenCalledWith(
        url,
        expect.objectContaining({ timeout: 5000 })
      );
    });

    it("throws when the network request fails", async () => {
      mockedAxios.get.mockRejectedValueOnce(new Error("Network error"));
      await expect(CircuitArtifactDownloader.download(url)).rejects.toThrow("Network error");
    });
  });

  describe("download — checksum verification", () => {
    it("returns the buffer when the checksum matches", async () => {
      const result = await CircuitArtifactDownloader.download(url, {
        expectedChecksum: correctChecksum,
      });
      expect(result).toBe(data);
    });

    it("throws ArtifactChecksumError when the checksum does not match", async () => {
      const wrongChecksum = "a".repeat(64);
      await expect(
        CircuitArtifactDownloader.download(url, { expectedChecksum: wrongChecksum })
      ).rejects.toThrow(ArtifactChecksumError);
    });

    it("error contains url, expected, and actual values", async () => {
      const wrongChecksum = "b".repeat(64);
      let caught: ArtifactChecksumError | undefined;
      try {
        await CircuitArtifactDownloader.download(url, { expectedChecksum: wrongChecksum });
      } catch (e) {
        caught = e as ArtifactChecksumError;
      }

      expect(caught).toBeInstanceOf(ArtifactChecksumError);
      expect(caught!.artifactUrl).toBe(url);
      expect(caught!.expected).toBe(wrongChecksum);
      expect(caught!.actual).toBe(correctChecksum);
      expect(caught!.code).toBe("ARTIFACT_CHECKSUM_MISMATCH");
    });

    it("error message mentions the artifact URL", async () => {
      let caught: ArtifactChecksumError | undefined;
      try {
        await CircuitArtifactDownloader.download(url, { expectedChecksum: "f".repeat(64) });
      } catch (e) {
        caught = e as ArtifactChecksumError;
      }
      expect(caught!.message).toContain(url);
    });

    it("is case-insensitive: upper-case expected checksum still passes", async () => {
      const upperChecksum = correctChecksum.toUpperCase();
      await expect(
        CircuitArtifactDownloader.download(url, { expectedChecksum: upperChecksum })
      ).resolves.toBeDefined();
    });

    it("is case-insensitive: upper-case wrong checksum still fails as ArtifactChecksumError", async () => {
      const upperWrongChecksum = "ABCD".repeat(16);
      await expect(
        CircuitArtifactDownloader.download(url, { expectedChecksum: upperWrongChecksum })
      ).rejects.toThrow(ArtifactChecksumError);
    });

    it("only throws ArtifactChecksumError on mismatch, not on network failure", async () => {
      mockedAxios.get.mockRejectedValueOnce(new Error("timeout"));
      const error = await CircuitArtifactDownloader.download(url, {
        expectedChecksum: correctChecksum,
      }).catch((e) => e);

      expect(error).not.toBeInstanceOf(ArtifactChecksumError);
    });
  });

  describe("download — different artifact types", () => {
    it("verifies .wasm artifact", async () => {
      const wasmData = makeBuffer(128, 0x00);
      const wasmUrl = "https://example.com/circuit.wasm";
      const wasmChecksum = sha256hex(wasmData);
      mockedAxios.get.mockResolvedValueOnce({ data: wasmData });

      const result = await CircuitArtifactDownloader.download(wasmUrl, {
        expectedChecksum: wasmChecksum,
      });
      expect(result).toBe(wasmData);
    });

    it("verifies .zkey artifact", async () => {
      const zkeyData = makeBuffer(512, 0xff);
      const zkeyUrl = "https://example.com/circuit.zkey";
      const zkeyChecksum = sha256hex(zkeyData);
      mockedAxios.get.mockResolvedValueOnce({ data: zkeyData });

      const result = await CircuitArtifactDownloader.download(zkeyUrl, {
        expectedChecksum: zkeyChecksum,
      });
      expect(result).toBe(zkeyData);
    });
  });
});

// ── sha256hex utility ────────────────────────────────────────────────────────

describe("CircuitArtifactDownloader.sha256hex", () => {
  it("returns the correct hex-encoded SHA-256 digest", () => {
    const buf = new TextEncoder().encode("hello").buffer;
    const expected = createHash("sha256").update(Buffer.from(buf)).digest("hex");
    expect(CircuitArtifactDownloader.sha256hex(buf)).toBe(expected);
  });

  it("returns a 64-character hex string", () => {
    const buf = makeBuffer(32);
    expect(CircuitArtifactDownloader.sha256hex(buf)).toHaveLength(64);
  });

  it("returns different hashes for different buffers", () => {
    const a = makeBuffer(32, 0x01);
    const b = makeBuffer(32, 0x02);
    expect(CircuitArtifactDownloader.sha256hex(a)).not.toBe(
      CircuitArtifactDownloader.sha256hex(b)
    );
  });

  it("returns the same hash for the same buffer content", () => {
    const a = makeBuffer(32, 0x0f);
    const b = makeBuffer(32, 0x0f);
    expect(CircuitArtifactDownloader.sha256hex(a)).toBe(CircuitArtifactDownloader.sha256hex(b));
  });
});

// ── ArtifactChecksumError ────────────────────────────────────────────────────

describe("ArtifactChecksumError", () => {
  const err = new ArtifactChecksumError(
    "Checksum mismatch for https://x/f.wasm: expected aaa, got bbb",
    "https://x/f.wasm",
    "aaa",
    "bbb"
  );

  it("is an instance of Error", () => {
    expect(err).toBeInstanceOf(Error);
  });

  it("sets name to ArtifactChecksumError", () => {
    expect(err.name).toBe("ArtifactChecksumError");
  });

  it("sets code to ARTIFACT_CHECKSUM_MISMATCH", () => {
    expect(err.code).toBe("ARTIFACT_CHECKSUM_MISMATCH");
  });

  it("exposes artifactUrl", () => {
    expect(err.artifactUrl).toBe("https://x/f.wasm");
  });

  it("exposes expected checksum", () => {
    expect(err.expected).toBe("aaa");
  });

  it("exposes actual checksum", () => {
    expect(err.actual).toBe("bbb");
  });

  it("includes a descriptive message", () => {
    expect(err.message).toContain("https://x/f.wasm");
  });
});
