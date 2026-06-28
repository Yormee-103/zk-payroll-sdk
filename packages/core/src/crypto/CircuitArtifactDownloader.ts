import { createHash } from "crypto";
import axios from "axios";
import { ArtifactChecksumError } from "./ArtifactChecksumError";

export interface DownloadOptions {
  /** Expected hex-encoded SHA-256 digest; omit to skip verification */
  expectedChecksum?: string;
  /** Axios timeout in milliseconds */
  timeoutMs?: number;
}

/**
 * Downloads a circuit artifact from a remote URL and optionally verifies its
 * SHA-256 checksum before returning the raw bytes.
 *
 * Throws ArtifactChecksumError when the digest does not match.
 * Throws an Error (or AxiosError) when the download itself fails.
 */
export class CircuitArtifactDownloader {
  static async download(url: string, options: DownloadOptions = {}): Promise<ArrayBuffer> {
    const { expectedChecksum, timeoutMs = 30000 } = options;

    const response = await axios.get<ArrayBuffer>(url, {
      responseType: "arraybuffer",
      timeout: timeoutMs,
    });

    const data: ArrayBuffer = response.data;

    if (expectedChecksum !== undefined) {
      const actual = CircuitArtifactDownloader.sha256hex(data);
      if (actual !== expectedChecksum.toLowerCase()) {
        throw new ArtifactChecksumError(
          `Checksum mismatch for artifact at ${url}: expected ${expectedChecksum}, got ${actual}`,
          url,
          expectedChecksum.toLowerCase(),
          actual
        );
      }
    }

    return data;
  }

  static sha256hex(data: ArrayBuffer): string {
    return createHash("sha256").update(Buffer.from(data)).digest("hex");
  }
}
