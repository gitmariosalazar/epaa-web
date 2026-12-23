import type {
  ModalLegacySize,
  ModalResolvedDimensions,
  ModalSizeInput,
  ModalSizePresetSpec,
  ModalViewportPreset
} from './ModalSizePreset';

/**
 * Open/Closed catalog of responsive viewport presets (`S`, `M`, `L`, `Total`).
 * Extending or tuning sizes happens solely in this single domain catalog.
 */
export const DEFAULT_MODAL_SIZE_PRESETS: readonly ModalSizePresetSpec[] =
  Object.freeze([
    {
      id: 'sm',
      label: 'S',
      description: 'Tamaño compacto (600px)',
      width: 'min(600px, 95vw)',
      maxWidth: 'min(600px, 95vw)',
      maxHeight: '90vh'
    },
    {
      id: 'md',
      label: 'M',
      description: 'Tamaño mediano (860px)',
      width: 'min(860px, 95vw)',
      maxWidth: 'min(860px, 95vw)',
      maxHeight: '90vh'
    },
    {
      id: 'lg',
      label: 'L',
      description: 'Tamaño grande (1160px)',
      width: 'min(1160px, 95vw)',
      maxWidth: 'min(1160px, 95vw)',
      maxHeight: '92vh'
    },
    {
      id: 'full',
      label: 'Total',
      description: 'Pantalla completa (96% × 95%)',
      width: '96vw',
      maxWidth: '96vw',
      height: '95vh',
      maxHeight: '95vh'
    }
  ]);

const LEGACY_SIZE_TO_PRESET: Readonly<Record<ModalLegacySize, ModalViewportPreset>> =
  Object.freeze({
    sm: 'sm',
    md: 'md',
    lg: 'lg',
    xl: 'lg',
    xxl: 'lg',
    full: 'full'
  });

const normalizeCssDimension = (
  value?: string | number
): string | undefined => {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
};

const extractNumericPxHint = (value?: string | number): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;

  const trimmed = value.trim().toLowerCase();
  const pxMatch = /^(\d+(?:\.\d+)?)px$/.exec(trimmed);
  if (pxMatch) return Number.parseFloat(pxMatch[1]);

  const vwMatch = /^(\d+(?:\.\d+)?)vw$/.exec(trimmed);
  if (vwMatch) {
    const vw = Number.parseFloat(vwMatch[1]);
    return vw >= 90 ? 1600 : vw >= 75 ? 1160 : vw >= 55 ? 860 : 600;
  }

  return null;
};

/**
 * Pure Domain Policy (SRP / OCP) responsible for:
 * 1. Inferring the closest semantic preset (`S`/`M`/`L`/`Total`) from legacy Modal props.
 * 2. Computing final CSS dimensions while preserving 100% backward compatibility
 *    when the user has not explicitly overridden the modal size.
 */
export const ModalSizePolicy = {
  getPresetSpec(
    presetId: ModalViewportPreset,
    presets: readonly ModalSizePresetSpec[] = DEFAULT_MODAL_SIZE_PRESETS
  ): ModalSizePresetSpec {
    return (
      presets.find((item) => item.id === presetId) ??
      DEFAULT_MODAL_SIZE_PRESETS[1]
    );
  },

  resolveInitialPreset(input: ModalSizeInput): ModalViewportPreset {
    if (input.defaultSizePreset) {
      return input.defaultSizePreset;
    }

    const customWidthPx =
      extractNumericPxHint(input.maxWidth) ?? extractNumericPxHint(input.width);

    if (customWidthPx !== null) {
      if (customWidthPx <= 640) return 'sm';
      if (customWidthPx <= 940) return 'md';
      if (customWidthPx <= 1280) return 'lg';
      return 'full';
    }

    return LEGACY_SIZE_TO_PRESET[input.size] ?? 'md';
  },

  resolveDimensions(
    input: ModalSizeInput,
    userSelectedPreset: ModalViewportPreset | null,
    presets: readonly ModalSizePresetSpec[] = DEFAULT_MODAL_SIZE_PRESETS
  ): ModalResolvedDimensions {
    const activePresetOverride =
      userSelectedPreset ?? input.defaultSizePreset ?? null;

    const callerHeight = normalizeCssDimension(input.height);
    const callerMaxHeight = normalizeCssDimension(input.maxHeight);

    // When the user clicked a preset (or caller explicitly opted into defaultSizePreset),
    // apply that preset's responsive width while respecting an explicit caller height
    // (e.g. 95vh on DocumentPreviewModal) unless switching to Total.
    if (activePresetOverride !== null) {
      const spec = this.getPresetSpec(activePresetOverride, presets);
      const isFullPreset = spec.id === 'full';
      const resolvedHeight = isFullPreset
        ? spec.height
        : callerHeight;
      const resolvedMaxHeight = isFullPreset
        ? spec.maxHeight
        : callerMaxHeight ?? (resolvedHeight ? '95vh' : spec.maxHeight);

      return {
        width: spec.width,
        maxWidth: spec.maxWidth,
        height: resolvedHeight,
        maxHeight: resolvedMaxHeight,
        useLegacySizeClass: false,
        isFullPreset
      };
    }

    // Default untouched behavior: 100% identical to original Modal sizing
    const resolvedWidth = normalizeCssDimension(input.width);
    const resolvedMaxWidth =
      normalizeCssDimension(input.maxWidth) ??
      (resolvedWidth ? '100vw' : undefined);
    const resolvedHeight = callerHeight;
    const resolvedMaxHeight =
      callerMaxHeight ?? (resolvedHeight ? '100%' : undefined);
    const hasCustomWidth = Boolean(resolvedWidth || resolvedMaxWidth);

    return {
      width: resolvedWidth,
      maxWidth: resolvedMaxWidth,
      height: resolvedHeight,
      maxHeight: resolvedMaxHeight,
      useLegacySizeClass: !hasCustomWidth,
      isFullPreset: input.size === 'full'
    };
  }
} as const;
