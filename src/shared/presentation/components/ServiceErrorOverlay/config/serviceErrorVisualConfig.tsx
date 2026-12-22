import React from 'react';
import {
  AlertTriangle,
  Clock,
  ServerCrash,
  ShieldAlert,
  WifiOff
} from 'lucide-react';
import type { ButtonColor } from '../../Button/Button';
import type { ServiceErrorCategory } from '../domain/ServiceErrorDescriptor';

export interface ServiceErrorVisualMeta {
  readonly accentToken: string;
  readonly secondaryToken: string;
  readonly buttonColor: ButtonColor;
  readonly pulseEmblem?: boolean;
  readonly renderIcon: (size?: number) => React.ReactNode;
}

/**
 * Declarative visual registry for `ServiceErrorOverlay` categories (SRP & OCP).
 */
export const SERVICE_ERROR_VISUAL_MAP: Readonly<
  Record<ServiceErrorCategory, ServiceErrorVisualMeta>
> = {
  network: {
    accentToken: 'var(--palette-red)',
    secondaryToken: 'var(--palette-rose)',
    buttonColor: 'red',
    pulseEmblem: true,
    renderIcon: (size = 20) => <WifiOff size={size} strokeWidth={2} />
  },
  timeout: {
    accentToken: 'var(--palette-amber)',
    secondaryToken: 'var(--palette-orange)',
    buttonColor: 'amber',
    pulseEmblem: true,
    renderIcon: (size = 20) => <Clock size={size} strokeWidth={2} />
  },
  server: {
    accentToken: 'var(--palette-rose)',
    secondaryToken: 'var(--palette-red)',
    buttonColor: 'rose',
    renderIcon: (size = 20) => <ServerCrash size={size} strokeWidth={2} />
  },
  auth: {
    accentToken: 'var(--palette-orange)',
    secondaryToken: 'var(--palette-amber)',
    buttonColor: 'orange',
    renderIcon: (size = 20) => <ShieldAlert size={size} strokeWidth={2} />
  },
  unknown: {
    accentToken: 'var(--palette-red)',
    secondaryToken: 'var(--palette-orange)',
    buttonColor: 'red',
    renderIcon: (size = 20) => <AlertTriangle size={size} strokeWidth={2} />
  }
};

export function getServiceErrorVisualMeta(
  category: ServiceErrorCategory
): ServiceErrorVisualMeta {
  return SERVICE_ERROR_VISUAL_MAP[category] ?? SERVICE_ERROR_VISUAL_MAP.unknown;
}
