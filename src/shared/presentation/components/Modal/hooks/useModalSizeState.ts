import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ModalResolvedDimensions,
  ModalSizeInput,
  ModalSizePresetSpec,
  ModalViewportPreset
} from '../domain/ModalSizePreset';
import {
  DEFAULT_MODAL_SIZE_PRESETS,
  ModalSizePolicy
} from '../domain/ModalSizePolicy';

export interface UseModalSizeStateParams extends ModalSizeInput {
  readonly isOpen: boolean;
  readonly presets?: readonly ModalSizePresetSpec[];
  readonly onPresetChange?: (preset: ModalViewportPreset) => void;
}

export interface UseModalSizeStateResult {
  readonly activePreset: ModalViewportPreset;
  readonly presets: readonly ModalSizePresetSpec[];
  readonly dimensions: ModalResolvedDimensions;
  readonly selectPreset: (preset: ModalViewportPreset) => void;
}

/**
 * Single Responsibility hook coordinating interactive modal size transitions
 * (`S` / `M` / `L` / `Total`) and resetting user overrides when a modal reopens.
 */
export function useModalSizeState({
  isOpen,
  size,
  width,
  maxWidth,
  height,
  maxHeight,
  defaultSizePreset,
  presets = DEFAULT_MODAL_SIZE_PRESETS,
  onPresetChange
}: UseModalSizeStateParams): UseModalSizeStateResult {
  const [userSelectedPreset, setUserSelectedPreset] =
    useState<ModalViewportPreset | null>(null);

  // Reset user override whenever the modal closes or caller changes default preset
  useEffect(() => {
    if (!isOpen) {
      setUserSelectedPreset(null);
    }
  }, [isOpen, defaultSizePreset]);

  const sizeInput = useMemo<ModalSizeInput>(
    () => ({
      size,
      width,
      maxWidth,
      height,
      maxHeight,
      defaultSizePreset
    }),
    [size, width, maxWidth, height, maxHeight, defaultSizePreset]
  );

  const initialPreset = useMemo(
    () => ModalSizePolicy.resolveInitialPreset(sizeInput),
    [sizeInput]
  );

  const activePreset = userSelectedPreset ?? initialPreset;

  const dimensions = useMemo(
    () => ModalSizePolicy.resolveDimensions(sizeInput, userSelectedPreset, presets),
    [sizeInput, userSelectedPreset, presets]
  );

  const selectPreset = useCallback(
    (preset: ModalViewportPreset) => {
      setUserSelectedPreset(preset);
      onPresetChange?.(preset);
    },
    [onPresetChange]
  );

  return {
    activePreset,
    presets,
    dimensions,
    selectPreset
  };
}
