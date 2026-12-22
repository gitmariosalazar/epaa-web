/**
 * DOMAIN PORT (DIP) — CroquisImageNormalizerPort
 */

export interface NormalizedCroquisImage {
  readonly dataUrl: string;
  readonly fileName: string;
}

export interface CroquisImageNormalizerPort {
  normalizeToCroquisCanvas(
    file: File,
    targetWidth?: number,
    targetHeight?: number
  ): Promise<NormalizedCroquisImage>;
}
