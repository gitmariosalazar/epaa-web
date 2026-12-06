import React from 'react';
import type {
  BenefitRecordStatus,
  BenefitStatus,
  BenefitType,
} from '../../domain/dto/benefit-process.dto';
import {
  BENEFIT_RECORD_STATUS_CONFIG,
  BENEFIT_TYPE_CONFIG,
  getBenefitStatusConfig,
} from '../config/benefitProcessConfig';
import '../styles/BenefitProcess.css';
import '../styles/BenefitStatusBadge.css';

const STATUS_MODIFIER_MAP: Record<BenefitStatus, string> = {
  DRAFT: 'bp-status-badge--draft',
  DOCS_SUBMITTED: 'bp-status-badge--docs-submitted',
  DOCS_REJECTED: 'bp-status-badge--docs-rejected',
  DOCS_APPROVED: 'bp-status-badge--docs-approved',
  SUMINISTRO_ACTIVO: 'bp-status-badge--suministro-activo',
  ANULADA: 'bp-status-badge--anulada',
};

const TYPE_MODIFIER_MAP: Record<BenefitType, string> = {
  TERCERA_EDAD: 'bp-type-badge--tercera-edad',
  DISCAPACIDAD: 'bp-type-badge--discapacidad',
};

const DOC_STATUS_CONFIG: Record<string, { modifier: string; label: string }> = {
  APROBADO: { modifier: 'bp-doc-badge--aprobado', label: 'APROBADO' },
  RECHAZADO: { modifier: 'bp-doc-badge--rechazado', label: 'RECHAZADO' },
  CARGADO: { modifier: 'bp-doc-badge--cargado', label: 'CARGADO' },
  PENDIENTE: { modifier: 'bp-doc-badge--pendiente', label: 'PENDIENTE' },
};

const RECORD_STATUS_MODIFIER_MAP: Record<BenefitRecordStatus, string> = {
  ACTIVO: 'bp-record-badge--activo',
  REVOCADO: 'bp-record-badge--revocado',
  VENCIDO: 'bp-record-badge--vencido',
};

export const BenefitStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const cfg = getBenefitStatusConfig(status);
  const normalized = status?.toUpperCase() as BenefitStatus;
  const modifier = STATUS_MODIFIER_MAP[normalized] ?? 'bp-badge--default';
  return (
    <span className={`bp-pill ${modifier}`} title={cfg.description}>
      {cfg.shortLabel}
    </span>
  );
};

export const BenefitTypeBadge: React.FC<{ type: BenefitType }> = ({ type }) => {
  const cfg = BENEFIT_TYPE_CONFIG[type];
  const modifier = TYPE_MODIFIER_MAP[type] ?? 'bp-badge--default';
  return (
    <span className={`bp-pill ${modifier}`} title={cfg.lawReference}>
      {cfg.shortLabel}
    </span>
  );
};

export const BenefitDocumentStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const normalized = status?.toUpperCase();
  const cfg = DOC_STATUS_CONFIG[normalized] ?? {
    modifier: 'bp-badge--default',
    label: status || 'N/D',
  };

  return <span className={`bp-pill ${cfg.modifier}`}>{cfg.label}</span>;
};

export const BenefitRecordStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const normalized = status?.toUpperCase() as BenefitRecordStatus;
  const cfg = BENEFIT_RECORD_STATUS_CONFIG[normalized] ?? {
    label: status || 'N/D',
  };
  const modifier =
    RECORD_STATUS_MODIFIER_MAP[normalized] ?? 'bp-badge--default';

  return <span className={`bp-pill ${modifier}`}>{cfg.label}</span>;
};
