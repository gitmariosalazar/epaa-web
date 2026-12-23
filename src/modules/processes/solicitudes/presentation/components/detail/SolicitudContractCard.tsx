/**
 * SolicitudContractCard — Enterprise Portal
 *
 * SRP: Displays the contract summary (number, total value, signature status)
 *      and direct preview/download controls for BOTH generated and signed
 *      official contracts (Agua Potable EPAA-AA-FCO-07 & Canalización EPAA-AA-FCO-08).
 * Strict TypeScript: zero `any`.
 */
import React, { useState } from 'react';
import {
  CheckCircle2,
  DollarSign,
  Droplets,
  Eye,
  FileCheck,
  FileSignature,
  Hash,
  Layers
} from 'lucide-react';
import { Card } from '@/shared/presentation/components/Card/Card';
import { Alert } from '@/shared/presentation/components/Alert';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal/DocumentPreviewModal';
import { useDocumentPreview } from '@/modules/documents/presentation/hooks/useDocumentPreview';
import type { RequestDetailByClientResponse } from '../../../domain/models/Solicitud';

interface SolicitudContractCardProps {
  readonly solicitud: RequestDetailByClientResponse;
}

interface ActivePreviewTarget {
  readonly url: string;
  readonly title: string;
  readonly fileName: string;
}

const resolveSignatureBadge = (
  estadoFirma: string | null | undefined
): { label: string; color: string } => {
  switch ((estadoFirma ?? '').toUpperCase()) {
    case 'COMPLETO':
      return { label: 'FIRMADO COMPLETO', color: '#10b981' };
    case 'FIRMADO_USUARIO':
    case 'FIRMADO_CLIENTE':
      return { label: 'FIRMADO POR CLIENTE · PENDIENTE EPAA', color: '#f59e0b' };
    case 'FIRMADO_EPAA':
      return { label: 'FIRMADO POR EPAA · PENDIENTE CLIENTE', color: '#6366f1' };
    default:
      return { label: 'PENDIENTE DE FIRMAS', color: '#64748b' };
  }
};

export const SolicitudContractCard: React.FC<SolicitudContractCardProps> = ({
  solicitud
}) => {
  const [activePreview, setActivePreview] =
    useState<ActivePreviewTarget | null>(null);

  const { blobUrl, mimeType, loading, error } = useDocumentPreview(
    undefined,
    activePreview?.url
  );

  if (!solicitud.contratoId && !solicitud.numeroContrato) {
    return null;
  }

  const badge = resolveSignatureBadge(solicitud.estadoFirma);
  const safeCode = (
    solicitud.numeroContrato ||
    solicitud.solicitudNumero ||
    'contrato'
  ).replace(/[^a-zA-Z0-9_-]/g, '');

  const waterGenerated = solicitud.urlContratoAguaGenerado?.trim() || null;
  const sewerGenerated =
    solicitud.urlContratoCanalizacionGenerado?.trim() || null;
  const waterSigned = solicitud.urlContratoAguaFirmado?.trim() || null;
  const sewerSigned = solicitud.urlContratoCanalizacionFirmado?.trim() || null;
  const legacySigned = solicitud.urlContratoFirmado?.trim() || null;

  const hasAnyDocument = Boolean(
    waterGenerated || sewerGenerated || waterSigned || sewerSigned || legacySigned
  );

  return (
    <>
      <Card className="sol-detail-card">
        <div className="sol-detail-card__title-row">
          <FileSignature
            size={16}
            className="sol-detail-card__title-icon"
            style={{ color: '#ec4899' }}
          />
          <h3 className="sol-detail-card__title">Contratos de Servicio</h3>
          <div style={{ marginLeft: 'auto' }}>
            <ColorChip
              color={badge.color}
              label={badge.label}
              variant="soft"
              size="xs"
            />
          </div>
        </div>

        <div className="sol-detail-grid">
          {solicitud.observacionFirma?.trim() && (
            <div className="sol-detail-item sol-detail-item--full">
              <Alert
                type="warning"
                size="small"
                dismissible={false}
                message={`Firma observada y devuelta al cliente: ${solicitud.observacionFirma}`}
              />
            </div>
          )}

          {solicitud.numeroContrato && (
            <div className="sol-detail-item">
              <span className="sol-detail-item__label">
                <Hash size={11} style={{ display: 'inline', marginRight: 4 }} />
                N° Contrato
              </span>
              <span className="sol-detail-item__value">
                <strong>{solicitud.numeroContrato}</strong>
              </span>
            </div>
          )}

          {solicitud.valorTotal != null && (
            <div className="sol-detail-item">
              <span className="sol-detail-item__label">
                <DollarSign
                  size={11}
                  style={{ display: 'inline', marginRight: 4 }}
                />
                Valor Total
              </span>
              <span
                className="sol-detail-item__value"
                style={{ fontWeight: 700, color: 'var(--accent)' }}
              >
                ${solicitud.valorTotal.toFixed(2)}
              </span>
            </div>
          )}

          {hasAnyDocument && (
            <div className="sol-detail-item sol-detail-item--full">
              <span className="sol-detail-item__label">
                Documentos del Contrato (Vista Previa / Descarga)
              </span>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  marginTop: '0.35rem'
                }}
              >
                {waterSigned && (
                  <Button
                    type="button"
                    variant="primary"
                    size="xs"
                    leftIcon={<CheckCircle2 size={13} />}
                    onClick={() =>
                      setActivePreview({
                        url: waterSigned,
                        title:
                          'Contrato de Agua Potable Firmado (EPAA-AA-FCO-07)',
                        fileName: `contrato-agua-potable-firmado-${safeCode}.pdf`
                      })
                    }
                  >
                    Ver Agua Potable Firmado
                  </Button>
                )}

                {sewerSigned && (
                  <Button
                    type="button"
                    variant="primary"
                    size="xs"
                    leftIcon={<CheckCircle2 size={13} />}
                    onClick={() =>
                      setActivePreview({
                        url: sewerSigned,
                        title:
                          'Contrato de Canalización Firmado (EPAA-AA-FCO-08)',
                        fileName: `contrato-canalizacion-firmado-${safeCode}.pdf`
                      })
                    }
                  >
                    Ver Canalización Firmado
                  </Button>
                )}

                {!waterSigned && !sewerSigned && legacySigned && (
                  <Button
                    type="button"
                    variant="primary"
                    size="xs"
                    leftIcon={<FileCheck size={13} />}
                    onClick={() =>
                      setActivePreview({
                        url: legacySigned,
                        title: 'Contrato de Servicio Firmado',
                        fileName: `contrato-firmado-${safeCode}.pdf`
                      })
                    }
                  >
                    Ver Contrato Firmado
                  </Button>
                )}

                {waterGenerated && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    leftIcon={<Droplets size={13} />}
                    onClick={() =>
                      setActivePreview({
                        url: waterGenerated,
                        title:
                          'Contrato de Agua Potable Generado (EPAA-AA-FCO-07)',
                        fileName: `contrato-agua-potable-${safeCode}.pdf`
                      })
                    }
                  >
                    <Eye size={12} /> Agua Potable Generado
                  </Button>
                )}

                {sewerGenerated && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    leftIcon={<Layers size={13} />}
                    onClick={() =>
                      setActivePreview({
                        url: sewerGenerated,
                        title:
                          'Contrato de Canalización Generado (EPAA-AA-FCO-08)',
                        fileName: `contrato-canalizacion-${safeCode}.pdf`
                      })
                    }
                  >
                    <Eye size={12} /> Canalización Generado
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>

      {activePreview && (
        <DocumentPreviewModal
          isOpen={Boolean(activePreview)}
          onClose={() => setActivePreview(null)}
          documentUrl={blobUrl}
          mimeType={mimeType}
          isLoading={loading}
          loadingMessage="Cargando documento del contrato..."
          errorMessage={error}
          title={activePreview.title}
          description={`Contrato ${solicitud.numeroContrato || ''} · Solicitud ${solicitud.solicitudNumero}`}
          fileName={activePreview.fileName}
          onOpenExternal={
            blobUrl
              ? () => window.open(blobUrl, '_blank', 'noopener,noreferrer')
              : undefined
          }
        />
      )}
    </>
  );
};
