import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  FileText,
  Gauge,
  Hash,
  Loader2,
  ShieldCheck,
  User,
} from 'lucide-react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import type { OwnerHistoryEntryResponseDto } from '../../domain/dto/owner-process.dto';
import { useOwnerProcessContext } from '../context/OwnerProcessContext';
import { formatOwnerDate } from '../config/ownerProcessConfig';
import { extractOwnerProcessErrorMessage } from '../../infrastructure/mappers/owner-process-error.helper';

interface OwnerKardexTimelineProps {
  entries: OwnerHistoryEntryResponseDto[];
  emptyMessage?: string;
}

/**
 * Componente reutilizable para renderizar el Kardex Histórico de Propietarios
 * (`public.propietario_acometida`), con acceso directo al documento de respaldo en `documents.documento`.
 */
export const OwnerKardexTimeline: React.FC<OwnerKardexTimelineProps> = ({
  entries,
  emptyMessage = 'No existen registros históricos de titularidad.',
}) => {
  const { getUnifiedDocumentPreviewUseCase } = useOwnerProcessContext();
  const [openingDocId, setOpeningDocId] = useState<string | null>(null);

  const handleOpenDocument = async (documentId: string) => {
    setOpeningDocId(documentId);
    try {
      const meta = await getUnifiedDocumentPreviewUseCase.execute(documentId);
      if (meta.downloadUrl) {
        window.open(meta.downloadUrl, '_blank', 'noopener,noreferrer');
      } else {
        MessageToastCustom(
          'warning',
          'El documento no dispone de una URL de descarga temporal.',
          'Sin vista previa',
        );
      }
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        extractOwnerProcessErrorMessage(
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
    return <div className="op-empty-box">{emptyMessage}</div>;
  }

  return (
    <div className="op-kardex-list">
      {entries.map((entry) => (
        <div
          key={entry.ownerRecordId}
          className={`op-kardex-card ${entry.isActive ? 'is-active' : ''}`}
        >
          <div className="op-kardex-card__top">
            <div className="op-kardex-card__owners">
              {entry.previousClientId ? (
                <>
                  <span className="op-kardex-owner op-kardex-owner--prev">
                    <User size={13} />
                    {entry.previousClientName || entry.previousClientId}
                    <small>({entry.previousClientId})</small>
                  </span>
                  <ArrowRight size={14} className="op-muted-inline" />
                </>
              ) : null}
              <span className="op-kardex-owner op-kardex-owner--curr">
                <ShieldCheck size={14} />
                {entry.currentClientName}
                <small>({entry.currentClientId})</small>
              </span>
            </div>

            <span
              className={`op-pill ${
                entry.isActive ? 'op-pill--success' : 'op-pill--neutral'
              }`}
            >
              {entry.validityStatus}
            </span>
          </div>

          <div className="op-kardex-card__meta">
            <span>
              <Hash size={12} /> Acometida: <strong>{entry.connectionId}</strong>
            </span>
            <span>
              <Calendar size={12} /> Desde: {formatOwnerDate(entry.startDate)}
            </span>
            <span>
              <Calendar size={12} /> Hasta:{' '}
              {entry.endDate ? formatOwnerDate(entry.endDate) : 'Vigente'}
            </span>
            {entry.meterNumber && (
              <span>
                <Gauge size={12} /> Medidor: {entry.meterNumber}
              </span>
            )}
            {entry.cutoffReading !== null && (
              <span>
                <Gauge size={12} /> Lectura corte: {entry.cutoffReading} m³
              </span>
            )}
            {entry.procedureNumber && (
              <span>
                <FileText size={12} /> Trámite: {entry.procedureNumber}
              </span>
            )}
          </div>

          {(entry.supportDocument || entry.observation) && (
            <div className="op-kardex-card__notes">
              {entry.supportDocument && (
                <div>
                  <strong>Respaldo:</strong> {entry.supportDocument}
                </div>
              )}
              {entry.observation && (
                <div>
                  <strong>Observación:</strong> {entry.observation}
                </div>
              )}
            </div>
          )}

          {entry.documentId && (
            <div className="op-kardex-card__footer">
              <button
                type="button"
                className="op-link-btn"
                disabled={openingDocId === entry.documentId}
                onClick={() => void handleOpenDocument(entry.documentId!)}
              >
                {openingDocId === entry.documentId ? (
                  <Loader2 size={13} className="op-spin" />
                ) : (
                  <ExternalLink size={13} />
                )}
                <span>
                  Ver respaldo digital:{' '}
                  {entry.documentOriginalName || entry.documentId}
                </span>
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
