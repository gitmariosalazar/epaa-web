/**
 * Legacy / caller-provided static size tokens supported by Modal.
 */
export type ModalLegacySize = 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'full';

/**
 * Interactive viewport presets exposed to the user in the modal header
 * (`S`, `M`, `L`, `Total`).
 */
export type ModalViewportPreset = 'sm' | 'md' | 'lg' | 'full';

export interface ModalSizePresetSpec {
  readonly id: ModalViewportPreset;
  readonly label: string;
  readonly description: string;
  readonly width: string;
  readonly maxWidth: string;
  readonly height?: string;
  readonly maxHeight: string;
}

export interface ModalSizeInput {
  readonly size: ModalLegacySize;
  readonly width?: string | number;
  readonly maxWidth?: string | number;
  readonly height?: string | number;
  readonly maxHeight?: string | number;
  readonly defaultSizePreset?: ModalViewportPreset;
}

export interface ModalResolvedDimensions {
  readonly width?: string;
  readonly maxWidth?: string;
  readonly height?: string;
  readonly maxHeight?: string;
  readonly useLegacySizeClass: boolean;
  readonly isFullPreset: boolean;
}
