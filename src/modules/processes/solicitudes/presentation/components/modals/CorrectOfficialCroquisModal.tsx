/**
 * PRESENTATION (SRP + OCP) — CorrectOfficialCroquisModal
 *
 * Dedicated, standalone modal for correcting a rejected EPAA-SERV Solicitud / Croquis
 * document directly from the request detail view (never redirects back to the wizard).
 *
 * Supports both workflows via the reused `OfficialSolicitudStep`:
 *  1. Regenerate the official EPAA-SERV PDF with interactive Croquis (Google Maps / Free OSM-Esri /
 *     Freehand / Uploaded Croquis Image + street labels + FirmaEC download/upload or on-screen signature).
 *  2. Upload an already-signed PDF directly.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FilePenLine, X } from 'lucide-react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import type {
  DocumentoAdjuntoResponse,
  RequestDetailByClientResponse
} from '../../../domain/models/Solicitud';
import type { OfficialSolicitudFormDraft } from '../../../domain/models/OfficialSolicitudForm';
import { validateOfficialSolicitudDraft } from '../../../domain/policies/OfficialSolicitudFormPolicy';
import {
  mapRequestDetailToOfficialSolicitudDraft,
  mapRequestDetailToSolicitudForm
} from '../../../domain/mappers/OfficialSolicitudDetailMapper';
import { OfficialSolicitudStep } from '../../pages/solicitud-nueva/OfficialSolicitudStep';

export interface CorrectOfficialCroquisModalProps {
  isOpen: boolean;
  onClose: () => void;
  solicitud: RequestDetailByClientResponse;
  document: DocumentoAdjuntoResponse;
  onConfirm: (correctedFile: File) => Promise<void> | void;
  isSubmitting?: boolean;
  confirmLabel?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'full';
  width?: string | number;
  maxWidth?: string | number;
  height?: string | number;
}

export const CorrectOfficialCroquisModal: React.FC<
  CorrectOfficialCroquisModalProps
> = ({
  isOpen,
  onClose,
  solicitud,
  document,
  onConfirm,
  isSubmitting = false,
  confirmLabel = 'Enviar Croquis / Solicitud Corregida',
  size = 'xl',
  width,
  maxWidth,
  height = '95vh'
}) => {
    const prefilledForm = useMemo(
      () => mapRequestDetailToSolicitudForm(solicitud),
      [solicitud]
    );

    const [draft, setDraft] = useState<OfficialSolicitudFormDraft>(() =>
      mapRequestDetailToOfficialSolicitudDraft(solicitud)
    );
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Re-initialize draft cleanly whenever modal opens for a document
    useEffect(() => {
      if (isOpen) {
        setDraft(mapRequestDetailToOfficialSolicitudDraft(solicitud));
        setErrors({});
      }
    }, [isOpen, document.id, solicitud]);

    const handleConfirm = async () => {
      const validationErrors = validateOfficialSolicitudDraft(draft);
      if (Object.keys(validationErrors).length > 0 || !draft.signedPdfFile) {
        setErrors(validationErrors);
        return;
      }

      setErrors({});
      await onConfirm(draft.signedPdfFile);
    };

    const docDisplayTitle =
      document.descripcionAdicional?.trim() ||
      'Solicitud de Servicios Varios (EPAA-SERV) y Croquis de Ubicación';

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Corregir Solicitud Oficial y Croquis"
        description={`${solicitud.solicitudNumero ?? solicitud.solicitudId} · ${docDisplayTitle}`}
        icon={<FilePenLine size={20} />}
        size={size}
        width={width}
        maxWidth={maxWidth}
        height={height}
        maxHeight={height}
        headerColor="indigo"
        footer={
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: '0.65rem',
              width: '100%',
              padding: '0.6rem 1rem',
              borderTop: '1px solid var(--border-color)'
            }}
          >
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<X size={15} />}
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="success"
              size="sm"
              isLoading={isSubmitting}
              disabled={isSubmitting || !draft.signedPdfFile}
              leftIcon={!isSubmitting ? <CheckCircle2 size={15} /> : undefined}
              onClick={() => {
                void handleConfirm();
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        }
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            padding: '0.75rem 0.5rem 1.25rem 0.5rem',
            minHeight: '100%',
            boxSizing: 'border-box'
          }}
        >
          {document.observacion && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                padding: '0.9rem 1rem',
                borderRadius: '10px',
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: 'var(--text-main)'
              }}
            >
              <AlertTriangle
                size={20}
                style={{ color: 'var(--error, #ef4444)', flexShrink: 0, marginTop: 2 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <strong style={{ fontSize: '0.86rem', color: 'var(--error, #ef4444)' }}>
                  Motivo del rechazo del analista
                </strong>
                <span style={{ fontSize: '0.84rem', lineHeight: 1.45 }}>
                  {document.observacion}
                </span>
              </div>
            </div>
          )}

          <OfficialSolicitudStep
            form={prefilledForm}
            draft={draft}
            onChange={(nextDraft) => {
              setDraft(nextDraft);
              if (Object.keys(errors).length > 0) {
                setErrors({});
              }
            }}
            errors={errors}
          />
        </div>
      </Modal>
    );
  };
