import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Calendar, Eye, FileText, Hash, User } from 'lucide-react';
import type { SuspensionHistoryEntryResponseDto } from '../../domain/dto/suspension-process.dto';
import { formatSuspensionStateTransition } from '../config/suspensionKardexConfig';
import { formatSuspensionDate } from '../config/suspensionProcessConfig';
import { SuspensionTypeBadge } from './SuspensionStatusBadge';

export interface SuspensionKardexRowProps {
  entry: SuspensionHistoryEntryResponseDto;
  onPreviewDocument: (entry: SuspensionHistoryEntryResponseDto) => void;
  isLoadingDocument: boolean;
}

/**
 * SuspensionKardexRow
 *
 * Pure presentational row rendered inside `DataList` for each suspension
 * history record. Emits `onPreviewDocument` to open `DocumentPreviewModal`.
 */
export const SuspensionKardexRow: React.FC<SuspensionKardexRowProps> = ({
  entry,
  onPreviewDocument,
  isLoadingDocument
}) => {
  const transitionLabel = formatSuspensionStateTransition(entry);

  return (
    <article className="sp-kardex-row">
      <div className="sp-kardex-row__cell">
        <span className="sp-kardex-row__conn-pill">
          <Hash size={11} />
          {entry.connectionId}
        </span>
        {entry.procedureNumber && (
          <span className="sp-kardex-row__sub" title={entry.procedureNumber}>
            Trámite: {entry.procedureNumber}
          </span>
        )}
      </div>

      <div className="sp-kardex-row__cell">
        <span className="sp-kardex-row__primary" title={entry.clientName}>
          <User size={12} className="sp-kardex-row__sub-icon" />
          {entry.clientName || entry.clientId}
        </span>
        <span className="sp-kardex-row__sub">{entry.clientId}</span>
      </div>

      <div className="sp-kardex-row__cell">
        <SuspensionTypeBadge type={entry.suspensionType} />
        <span className="sp-kardex-row__sub" title={transitionLabel}>
          {transitionLabel}
        </span>
      </div>

      <div className="sp-kardex-row__cell">
        <span className="sp-kardex-row__reason" title={entry.reason}>
          {entry.reason}
        </span>
        {entry.observations && (
          <span className="sp-kardex-row__sub" title={entry.observations}>
            Obs: {entry.observations}
          </span>
        )}
      </div>

      <div className="sp-kardex-row__cell">
        <span className="sp-kardex-row__date">
          <Calendar size={11} />
          {formatSuspensionDate(entry.effectiveDate)}
        </span>
        <span className="sp-kardex-row__sub">
          {entry.operatorUsername ? `Op: ${entry.operatorUsername} · ` : ''}
          {entry.origin}
        </span>
      </div>

      <div className="sp-kardex-row__action">
        {entry.documentId ? (
          <Button
            type="button"
            size="xs"
            variant="dashed"
            isLoading={isLoadingDocument}
            onClick={() => onPreviewDocument(entry)}
            leftIcon={<FileText size={12} />}
            rightIcon={<Eye size={12} />}
            title={entry.documentName || 'Ver respaldo digital'}
            className="sp-kardex-row__doc-btn"
          >
            Ver respaldo
          </Button>
        ) : (
          <span className="sp-kardex-row__sub">Sin respaldo</span>
        )}
      </div>
    </article>
  );
};
