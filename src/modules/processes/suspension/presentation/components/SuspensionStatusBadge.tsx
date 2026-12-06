import React from 'react';
import type { SuspensionType } from '../../domain/dto/suspension-process.dto';
import {
  getSuspensionStatusConfig,
  SUSPENSION_TYPE_CONFIG,
} from '../config/suspensionProcessConfig';

export const SuspensionStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const cfg = getSuspensionStatusConfig(status);
  return (
    <span
      className="sp-badge"
      style={{ color: cfg.color, background: cfg.bg }}
      title={cfg.description}
    >
      {cfg.label}
    </span>
  );
};

export const SuspensionTypeBadge: React.FC<{ type: SuspensionType }> = ({
  type,
}) => {
  const cfg = SUSPENSION_TYPE_CONFIG[type] ?? SUSPENSION_TYPE_CONFIG.TEMPORAL;
  return (
    <span className="sp-badge" style={{ color: cfg.color, background: cfg.bg }}>
      {cfg.shortLabel} ({cfg.targetStateName})
    </span>
  );
};

export const SuspensionDocumentStatusBadge: React.FC<{ status: string }> = ({
  status,
}) => {
  const upper = (status || '').toUpperCase();
  const cls =
    upper === 'APROBADO'
      ? 'sp-pill sp-pill--success'
      : upper === 'RECHAZADO'
        ? 'sp-pill sp-pill--danger'
        : upper === 'EXPIRADO'
          ? 'sp-pill sp-pill--neutral'
          : 'sp-pill sp-pill--warn';
  return <span className={cls}>{upper || 'CARGADO'}</span>;
};
