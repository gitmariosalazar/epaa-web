import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  CreditCard,
  ShieldCheck,
  FileEdit,
} from 'lucide-react';
import {
  getOwnerDocumentStatusConfig,
  getOwnerStatusConfig,
} from '../config/ownerProcessConfig';

interface StatusBadgeProps {
  status: string;
  compact?: boolean;
}

export const OwnerProcessStatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  compact = false,
}) => {
  const cfg = getOwnerStatusConfig(status);

  const renderIcon = () => {
    switch (cfg.code) {
      case 'SUMINISTRO_ACTIVO':
        return <ShieldCheck size={13} />;
      case 'DOCS_APPROVED':
        return <CheckCircle2 size={13} />;
      case 'DOCS_REJECTED':
        return <AlertCircle size={13} />;
      case 'ANULADA':
        return <XCircle size={13} />;
      case 'PAGO_PENDIENTE':
      case 'PAGO_CONFIRMADO':
        return <CreditCard size={13} />;
      case 'DRAFT':
        return <FileEdit size={13} />;
      default:
        return <Clock size={13} />;
    }
  };

  return (
    <span
      className="op-status-badge"
      style={{
        color: cfg.color,
        backgroundColor: cfg.bg,
        borderColor: cfg.border,
      }}
      title={cfg.description}
    >
      {renderIcon()}
      <span>{compact ? cfg.shortLabel : cfg.label}</span>
    </span>
  );
};

interface DocumentStatusBadgeProps {
  status: string;
}

export const OwnerDocumentStatusBadge: React.FC<DocumentStatusBadgeProps> = ({
  status,
}) => {
  const cfg = getOwnerDocumentStatusConfig(status);
  return (
    <span
      className="op-doc-badge"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}
    >
      {cfg.label}
    </span>
  );
};
