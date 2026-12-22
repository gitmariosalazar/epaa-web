/**
 * ServiceErrorOverlay
 *
 * Executive, Light & Dark adaptable error state component designed for maps,
 * dashboards, charts, and data panels when a network/API request fails.
 *
 * Clean Architecture & SOLID:
 * - SRP: Renders only presentation and local UI toggles (details/copy); error
 *        parsing & classification live in `ServiceErrorClassifier` (Domain) and
 *        visual tokens live in `serviceErrorVisualConfig`.
 * - OCP: Extensible via custom `classifier`, `placement`, `actions`, and overrides.
 * - ISP: Minimal required prop (`error`); all recovery/customization props are optional.
 * - DIP: Depends on the `ErrorClassifier` domain abstraction, never on Axios/fetch.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  RefreshCw,
  Terminal,
  X
} from 'lucide-react';
import { Button } from '../Button/Button';
import { ColorChip } from '../chip/ColorChip';
import { Tooltip } from '../common/Tooltip/Tooltip';
import type { ErrorClassifier } from './domain/ServiceErrorDescriptor';
import { defaultServiceErrorClassifier } from './domain/ServiceErrorClassifier';
import { getServiceErrorVisualMeta } from './config/serviceErrorVisualConfig';
import './ServiceErrorOverlay.css';

export type ServiceErrorOverlayPlacement =
  | 'overlay'
  | 'inline'
  | 'floating-bottom';

export interface ServiceErrorOverlayProps {
  /** Raw error string, Error instance, Axios error, or null/undefined. */
  error: unknown;
  /** Optional custom title overriding the classified title. */
  title?: string;
  /** Optional custom description overriding the classified description. */
  description?: string;
  /** Optional module/view badge shown next to the status chip (e.g. "Mapa SCADA"). */
  contextLabel?: string;
  /** Layout placement: centered overlay over map/canvas, inline block, or bottom floating card. */
  placement?: ServiceErrorOverlayPlacement;
  /** Retry callback; renders a "Reintentar" action button when provided. */
  onRetry?: () => void | Promise<void>;
  /** Shows loading spinner on the retry button while re-fetching. */
  isRetrying?: boolean;
  /** Custom label for the retry button. */
  retryLabel?: string;
  /** Dismiss callback; renders close/hide controls when provided. */
  onDismiss?: () => void;
  /** Whether to show the collapsible technical detail accordion (default: true). */
  showTechnicalDetail?: boolean;
  /** Optional extra secondary action slot (OCP). */
  secondaryAction?: React.ReactNode;
  /** Injectable domain classifier (DIP). Defaults to `defaultServiceErrorClassifier`. */
  classifier?: ErrorClassifier;
  /** Additional root class name. */
  className?: string;
}

export const ServiceErrorOverlay: React.FC<ServiceErrorOverlayProps> = ({
  error,
  title,
  description,
  contextLabel,
  placement = 'overlay',
  onRetry,
  isRetrying = false,
  retryLabel = 'Reintentar',
  onDismiss,
  showTechnicalDetail = true,
  secondaryAction,
  classifier = defaultServiceErrorClassifier,
  className = ''
}) => {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const descriptor = useMemo(() => {
    if (error === null || error === undefined || error === '') {
      return null;
    }
    return classifier.classify(error);
  }, [error, classifier]);

  // Reset UI micro-states when error changes
  useEffect(() => {
    setDetailsOpen(false);
    setCopied(false);
  }, [descriptor?.technicalDetail]);

  const handleCopyDetail = useCallback(async () => {
    if (!descriptor?.technicalDetail) return;
    try {
      await navigator.clipboard.writeText(descriptor.technicalDetail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in non-secure context; ignore gracefully
    }
  }, [descriptor?.technicalDetail]);

  if (!descriptor) {
    return null;
  }

  const visual = getServiceErrorVisualMeta(descriptor.category);
  const resolvedTitle = title ?? descriptor.title;
  const resolvedDescription = description ?? descriptor.description;
  const hasTechnicalDetail =
    showTechnicalDetail && Boolean(descriptor.technicalDetail);
  const hasFooterActions = Boolean(onRetry || onDismiss || secondaryAction);

  return (
    <div
      className={`seo-root seo-root--${placement} ${className}`.trim()}
      role="alert"
      aria-live="assertive"
    >
      <div
        className="seo-card"
        style={
          {
            '--seo-accent': visual.accentToken,
            '--seo-accent-2': visual.secondaryToken
          } as React.CSSProperties
        }
      >
        {/* Top semantic gradient bar */}
        <div className="seo-card__accent-bar" aria-hidden="true" />

        {/* Header */}
        <div className="seo-card__header">
          <div
            className={`seo-card__emblem ${
              visual.pulseEmblem ? 'seo-card__emblem--pulse' : ''
            }`}
            aria-hidden="true"
          >
            {visual.renderIcon(20)}
          </div>

          <div className="seo-card__head-meta">
            <div className="seo-card__badges">
              <ColorChip
                label={descriptor.badgeLabel}
                color={visual.accentToken}
                variant="soft"
                size="xs"
                withDot
                className="seo-card__status-chip"
              />
              {contextLabel && (
                <span className="seo-card__context-tag">{contextLabel}</span>
              )}
            </div>
            <h3 className="seo-card__title">{resolvedTitle}</h3>
          </div>

          {onDismiss && (
            <Tooltip
              content="Cerrar aviso"
              position="bottom"
              followCursor={false}
              themeColor="slate"
            >
              <Button
                type="button"
                variant="ghost"
                color="slate"
                size="xs"
                iconOnly
                circle
                className="seo-card__close-btn"
                onClick={onDismiss}
                aria-label="Cerrar mensaje de error"
                leftIcon={<X size={14} />}
              />
            </Tooltip>
          )}
        </div>

        {/* Body */}
        <div className="seo-card__body">
          <p className="seo-card__description">{resolvedDescription}</p>

          {descriptor.hint && (
            <div className="seo-card__hint">{descriptor.hint}</div>
          )}

          {hasTechnicalDetail && descriptor.technicalDetail && (
            <div className="seo-card__tech">
              <button
                type="button"
                className="seo-card__tech-toggle"
                onClick={() => setDetailsOpen((prev) => !prev)}
                aria-expanded={detailsOpen}
              >
                <span className="seo-card__tech-toggle-left">
                  <Terminal size={12} aria-hidden="true" />
                  <span>Detalle técnico</span>
                </span>
                {detailsOpen ? (
                  <ChevronUp size={13} aria-hidden="true" />
                ) : (
                  <ChevronDown size={13} aria-hidden="true" />
                )}
              </button>

              {detailsOpen && (
                <div className="seo-card__tech-box">
                  <code className="seo-card__tech-code">
                    {descriptor.technicalDetail}
                  </code>
                  <Tooltip
                    content={copied ? 'Copiado' : 'Copiar detalle'}
                    position="top"
                    followCursor={false}
                    themeColor={copied ? 'emerald' : 'slate'}
                  >
                    <button
                      type="button"
                      className={`seo-card__copy-btn ${
                        copied ? 'seo-card__copy-btn--copied' : ''
                      }`}
                      onClick={() => void handleCopyDetail()}
                      aria-label="Copiar detalle técnico"
                    >
                      {copied ? <Check size={12} /> : <Copy size={12} />}
                    </button>
                  </Tooltip>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        {hasFooterActions && (
          <div className="seo-card__footer">
            {onDismiss && (
              <Button
                type="button"
                variant="ghost"
                color="slate"
                size="xs"
                className="seo-card__dismiss-btn"
                onClick={onDismiss}
              >
                Ocultar
              </Button>
            )}

            {secondaryAction}

            {onRetry && (
              <Button
                type="button"
                variant="subtle"
                color={visual.buttonColor}
                size="xs"
                className="seo-card__retry-btn"
                onClick={() => void onRetry()}
                disabled={isRetrying}
                isLoading={isRetrying}
                leftIcon={<RefreshCw size={13} />}
              >
                {isRetrying ? 'Reintentando...' : retryLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
