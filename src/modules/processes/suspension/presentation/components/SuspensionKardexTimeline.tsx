import React, { useState } from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { ExternalLink, FileText, Hash, User } from 'lucide-react';
import type { SuspensionHistoryEntryResponseDto } from '../../domain/dto/suspension-process.dto';
import { useSuspensionProcessContext } from '../context/SuspensionProcessContext';
import { formatSuspensionDate } from '../config/suspensionProcessConfig';
import { SuspensionTypeBadge } from './SuspensionStatusBadge';
import { extractSuspensionProcessErrorMessage } from '../../infrastructure/mappers/suspension-process-error.helper';

interface SuspensionKardexTimelineProps {
  entries: SuspensionHistoryEntryResponseDto[];
}

export const SuspensionKardexTimeline: React.FC<
  SuspensionKardexTimelineProps
> = ({ entries }) => {
  const { getDocumentPreviewUseCase } = useSuspensionProcessContext();
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);

  const handleOpenDocument = async (documentId: string) => {
    setOpeningDocId(documentId);
    try {
      const preview = await getDocumentPreviewUseCase.execute(documentId);
      if (preview.downloadUrl) {
        window.open(preview.downloadUrl, '_blank', 'noopener,noreferrer');
      } else {
        MessageToastCustom(
          'warning',
          'No se obtuvo enlace de descarga para el documento.',
          'Sin enlace',
        );
      }
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractSuspensionProcessErrorMessage(
          err,
          'No se pudo abrir el documento de respaldo.',
        ),
        'Error al abrir documento',
      );
    } finally {
      setOpeningDocId(null);
    }
  };

  if (entries.length === 0) {
    return (
      <div className="sp-empty-box">
        No existen suspensiones registradas en el Kardex para este criterio.
      </div>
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
              marginTop: '0.2rem',
            }}
          >
            <span className="sp-timeline-item__date">
              Efectiva: {formatSuspensionDate(entry.effectiveDate)}
              {entry.operatorUsername ? ` · Operador: ${entry.operatorUsername}` : ''}
              {' · '}Origen: {entry.origin}
            </span>
            {entry.documentId && (
              <Button
                size="xs"
                variant="dashed"
                isLoading={openingDocId === entry.documentId}
                onClick={() => void handleOpenDocument(entry.documentId!)}
                leftIcon={<FileText size={12} />}
                rightIcon={<ExternalLink size={11} />}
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
