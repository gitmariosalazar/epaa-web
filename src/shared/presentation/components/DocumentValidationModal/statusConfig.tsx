/**
 * Pure presentation helpers & visual status config for DocumentValidationModal.
 * SRP: status normalization and status visual tokens only.
 */
import React from 'react';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';
import type { DocumentValidationStatus } from './types';

export interface ValidationStatusVisualConfig {
  label: string;
  color: string;
  bg: string;
  icon: React.ReactNode;
}

export const DOCUMENT_VALIDATION_STATUS_CONFIG: Record<
  DocumentValidationStatus,
  ValidationStatusVisualConfig
> = {
  PENDIENTE: {
    label: 'Pendiente',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    icon: <Clock size={12} />
  },
  APROBADO: {
    label: 'Aprobado',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    icon: <CheckCircle size={12} />
  },
  RECHAZADO: {
    label: 'Rechazado',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    icon: <AlertCircle size={12} />
  }
};

export const DEFAULT_QUICK_OBSERVATIONS: readonly string[] = [
  'Documento ilegible o borroso',
  'Documento incompleto (faltan páginas)',
  'Fecha de vigencia expirada',
  'Faltan firmas requeridas',
  'Los datos no coinciden con el titular',
  'Tipo de documento incorrecto'
];

export function normalizeDocumentValidationStatus(
  rawStatus: string | null | undefined
): DocumentValidationStatus {
  const upper = (rawStatus ?? '').trim().toUpperCase();
  if (upper === 'VALIDO' || upper === 'APROBADO') return 'APROBADO';
  if (upper === 'INVALIDO' || upper === 'RECHAZADO') return 'RECHAZADO';
  return 'PENDIENTE';
}
