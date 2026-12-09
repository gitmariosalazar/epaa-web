import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Eye, FileText, Hash, User } from 'lucide-react';
import type { SuspensionHistoryEntryResponseDto } from '../../domain/dto/suspension-process.dto';
import { formatSuspensionDate } from '../config/suspensionProcessConfig';
import { SuspensionTypeBadge } from './SuspensionStatusBadge';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';

export interface SuspensionKardexTimelineProps {
  entries: SuspensionHistoryEntryResponseDto[];
  onPreviewDocument?: (entry: SuspensionHistoryEntryResponseDto) => void;
  loadingDocumentId?: string | null;
}

/**
 * SuspensionKardexTimeline
 *
 * Pure presentational timeline for suspension history entries.
 *
 * SOLID:
 * - SRP: Renders Kardex history items and emits document preview intent.
 * - DIP: Receives `onPreviewDocument` callback via props instead of coupling
 *        directly to use cases, repositories, or modal/window side effects.
 */
export const SuspensionKardexTimeline: React.FC<
  SuspensionKardexTimelineProps
> = ({ entries, onPreviewDocument, loadingDocumentId = null }) => {
  if (entries.length === 0) {
    return (
      <EmptyState
        variant="info"
        message="No hay suspensiones registradas"
        description="No existen suspensiones registradas en el Kardex para este criterio."
      />
    );
  }

  return (
    <div className="sp-timeline">
      {entries.map((entry) => (
        <div key={entry.historyId} className="sp-timeline-item">
          <div className="sp-timeline-item__top">
            <span>Acometida {entry.connectionId}</span>
            <SuspensionTypeBadge type={entry.suspensionType} />
            {entry.previousStateName && (
              <span className="sp-pill sp-pill--neutral">
                {entry.previousStateName} → {entry.newStateName}
              </span>
            )}
            {entry.procedureNumber && (
              <span className="sp-pill sp-pill--neutral">
                <Hash size={11} /> {entry.procedureNumber}
              </span>
            )}
          </div>
          <span className="sp-timeline-item__comment">
            <User size={12} style={{ verticalAlign: 'middle' }} />{' '}
            <strong>{entry.clientName}</strong> ({entry.clientId}) ·{' '}
            {entry.reason}
          </span>
          {entry.observations && (
            <span className="sp-timeline-item__comment">
              Observaciones: {entry.observations}
            </span>
          )}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.65rem',
              marginTop: '0.2rem'
            }}
          >
            <span className="sp-timeline-item__date">
              Efectiva: {formatSuspensionDate(entry.effectiveDate)}
              {entry.operatorUsername
                ? ` · Operador: ${entry.operatorUsername}`
                : ''}
              {' · '}Origen: {entry.origin}
            </span>
            {entry.documentId && onPreviewDocument && (
              <Button
                size="xs"
                variant="dashed"
                isLoading={loadingDocumentId === entry.documentId}
                onClick={() => onPreviewDocument(entry)}
                leftIcon={<FileText size={12} />}
                rightIcon={<Eye size={12} />}
              >
                {entry.documentName || 'Ver respaldo digital'}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
