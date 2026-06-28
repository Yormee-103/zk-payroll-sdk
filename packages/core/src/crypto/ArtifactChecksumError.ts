/**
 * Thrown when a downloaded circuit artifact's checksum does not match the
 * expected value. Consumers must treat this as a fatal integrity failure and
 * must not use the artifact.
 */
export class ArtifactChecksumError extends Error {
  readonly code = "ARTIFACT_CHECKSUM_MISMATCH";

  constructor(
    message: string,
    public readonly artifactUrl: string,
    public readonly expected: string,
    public readonly actual: string
  ) {
    super(message);
    this.name = "ArtifactChecksumError";
  }
}
