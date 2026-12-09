import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  ArrowRight,
  Calendar,
  Eye,
  FileText,
  Gauge,
  Hash,
  ShieldCheck,
  User
} from 'lucide-react';
import type { OwnerHistoryEntryResponseDto } from '../../domain/dto/owner-process.dto';
import { formatOwnerDate } from '../config/ownerProcessConfig';

export interface OwnerKardexRowProps {
  entry: OwnerHistoryEntryResponseDto;
  onPreviewDocument: (entry: OwnerHistoryEntryResponseDto) => void;
  isLoadingDocument: boolean;
}

/**
 * OwnerKardexRow
 *
 * Pure presentational row rendered inside `DataList` for each historical
 * ownership entry. Emits `onPreviewDocument` to open `DocumentPreviewModal`.
 */
export const OwnerKardexRow: React.FC<OwnerKardexRowProps> = ({
  entry,
  onPreviewDocument,
  isLoadingDocument
}) => {
  return (
    <article
      className={`op-kardex-row ${entry.isActive ? 'op-kardex-row--active' : ''}`}
    >
      <div className="op-kardex-row__cell">
        <span className="op-kardex-row__conn-pill">
          <Hash size={11} />
          {entry.connectionId}
        </span>
        {entry.procedureNumber && (
          <span className="op-kardex-row__sub" title={entry.procedureNumber}>
            Trámite: {entry.procedureNumber}
          </span>
        )}
      </div>

      <div className="op-kardex-row__cell">
        <div className="op-kardex-row__transfer">
          <span
            className="op-kardex-row__primary"
            title={`${entry.currentClientName} (${entry.currentClientId})`}
          >
            <ShieldCheck size={13} className="op-kardex-row__icon-curr" />
            {entry.currentClientName}
          </span>
          <span className="op-kardex-row__sub">{entry.currentClientId}</span>
        </div>
        {entry.previousClientId && (
          <span
            className="op-kardex-row__sub"
            title={`Anterior: ${entry.previousClientName || entry.previousClientId} (${entry.previousClientId})`}
          >
            <User size={11} className="op-kardex-row__sub-icon" />
            {entry.previousClientName || entry.previousClientId}
            <ArrowRight size={10} className="op-kardex-row__sub-icon" />
          </span>
        )}
      </div>

      <div className="op-kardex-row__cell">
        <span className="op-kardex-row__date">
          <Calendar size={11} />
          Desde: {formatOwnerDate(entry.startDate)}
        </span>
        <span className="op-kardex-row__sub">
          Hasta: {entry.endDate ? formatOwnerDate(entry.endDate) : 'Vigente'}
        </span>
      </div>

      <div className="op-kardex-row__cell">
        <span className="op-kardex-row__meta">
          <Gauge size={11} className="op-kardex-row__sub-icon" />
          {entry.meterNumber ?? '—'}
        </span>
        {entry.cutoffReading !== null && (
          <span className="op-kardex-row__sub">
            Lectura corte: {entry.cutoffReading} m³
          </span>
        )}
      </div>

      <div className="op-kardex-row__cell">
        {entry.supportDocument ? (
          <span className="op-kardex-row__note" title={entry.supportDocument}>
            {entry.supportDocument}
          </span>
        ) : null}
        {entry.observation ? (
          <span className="op-kardex-row__sub" title={entry.observation}>
            Obs: {entry.observation}
          </span>
        ) : !entry.supportDocument ? (
          <span className="op-kardex-row__sub">—</span>
        ) : null}
      </div>

      <div className="op-kardex-row__cell">
        <span
          className={`op-pill ${
            entry.isActive ? 'op-pill--success' : 'op-pill--neutral'
          }`}
        >
          {entry.validityStatus}
        </span>
      </div>

      <div className="op-kardex-row__action">
        {entry.documentId ? (
          <Button
            type="button"
            size="xs"
            variant="dashed"
            isLoading={isLoadingDocument}
            onClick={() => onPreviewDocument(entry)}
            leftIcon={<FileText size={12} />}
            rightIcon={<Eye size={12} />}
            title={entry.documentOriginalName || 'Ver respaldo digital'}
            className="op-kardex-row__doc-btn"
          >
            Ver respaldo
          </Button>
        ) : (
          <span className="op-kardex-row__sub">Sin respaldo</span>
        )}
      </div>
    </article>
  );
};
