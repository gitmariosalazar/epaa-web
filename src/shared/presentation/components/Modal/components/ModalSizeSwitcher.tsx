import React from 'react';
import type {
  ModalSizePresetSpec,
  ModalViewportPreset
} from '../domain/ModalSizePreset';
import './ModalSizeSwitcher.css';

export interface ModalSizeSwitcherProps {
  readonly presets: readonly ModalSizePresetSpec[];
  readonly activePreset: ModalViewportPreset;
  readonly onSelect: (preset: ModalViewportPreset) => void;
  readonly ariaLabel?: string;
}

/**
 * Pure presentation segmented control (`S | M | L | Total`) rendered in the
 * modal header. Follows SRP, OCP (driven by preset catalog), and full a11y.
 */
export const ModalSizeSwitcher: React.FC<ModalSizeSwitcherProps> = ({
  presets,
  activePreset,
  onSelect,
  ariaLabel = 'Tamaño del modal'
}) => {
  return (
    <div
      className="modal-size-switcher"
      role="group"
      aria-label={ariaLabel}
    >
      {presets.map((preset) => {
        const isActive = activePreset === preset.id;
        return (
          <button
            key={preset.id}
            type="button"
            title={preset.description}
            aria-label={preset.description}
            aria-pressed={isActive}
            className={`modal-size-switcher__btn ${
              isActive ? 'modal-size-switcher__btn--active' : ''
            }`}
            onClick={() => onSelect(preset.id)}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
};
