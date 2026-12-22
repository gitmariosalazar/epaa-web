/**
 * Domain contracts and value objects for `ServiceErrorOverlay`.
 *
 * Clean Architecture:
 * - Zero React, DOM, or HTTP framework dependencies.
 * - Pure domain abstractions consumed by presentation via DIP (`ErrorClassifier`).
 */

export type ServiceErrorCategory =
  | 'network'
  | 'timeout'
  | 'server'
  | 'auth'
  | 'unknown';

export type ServiceErrorSeverity = 'error' | 'warning' | 'info';

export interface ServiceErrorDescriptor {
  readonly category: ServiceErrorCategory;
  readonly severity: ServiceErrorSeverity;
  readonly badgeLabel: string;
  readonly title: string;
  readonly description: string;
  readonly hint: string;
  readonly technicalDetail: string | null;
  readonly retryable: boolean;
}

export interface ErrorClassifier {
  classify(rawError: unknown): ServiceErrorDescriptor;
}
