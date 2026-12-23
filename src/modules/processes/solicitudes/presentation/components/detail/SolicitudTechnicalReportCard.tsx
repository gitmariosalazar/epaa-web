import React, { useState } from 'react';
import { BarChart2, CheckCircle, DollarSign, Eye, FileCheck2 } from 'lucide-react';
import { Card } from '@/shared/presentation/components/Card/Card';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import type { RequestDetailByClientResponse } from '../../../domain/models/Solicitud';
import { TechnicalFeasibilitySheetModal } from '../inspection-report/TechnicalFeasibilitySheetModal';
import { SignedInspectionReportPreviewModal } from '../inspection-report/SignedInspectionReportPreviewModal';

interface SolicitudTechnicalReportCardProps {
  solicitud: RequestDetailByClientResponse;
}

export const SolicitudTechnicalReportCard: React.FC<
  SolicitudTechnicalReportCardProps
> = ({ solicitud }) => {
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [signedPreviewOpen, setSignedPreviewOpen] = useState(false);

  const showReport =
    !!solicitud.informeId &&
    (!!solicitud.resultadoInforme || solicitud.costoMateriales != null);

  if (!showReport) return null;

  const statusColor = solicitud.informeAprobado
    ? '#10b981'
    : solicitud.informeAprobado === false
      ? '#ef4444'
      : '#f59e0b';

  const statusLabel = solicitud.informeAprobado
    ? 'APROBADO'
    : solicitud.informeAprobado === false
      ? 'RECHAZADO'
      : 'EN REVISIÓN';

  return (
    <Card className="sol-detail-card">
      <div className="sol-detail-card__title-row">
        <BarChart2
          size={16}
          className="sol-detail-card__title-icon"
          style={{ color: '#a855f7' }}
        />
        <h3 className="sol-detail-card__title">
          Informe Técnico de Inspección
        </h3>
        <div
          style={{
            marginLeft: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap'
          }}
        >
          <Button
            type="button"
            variant="outline"
            size="xs"
            leftIcon={<FileCheck2 size={13} />}
            onClick={() => setSheetModalOpen(true)}
          >
            Hoja EPAA-SERV (4 Firmas)
          </Button>
          {solicitud.urlInformeFirmado && (
            <Button
              type="button"
              variant="outline"
              size="xs"
              leftIcon={<Eye size={13} />}
              onClick={() => setSignedPreviewOpen(true)}
            >
              Ver PDF Firmado
            </Button>
          )}
          <ColorChip
            color={statusColor}
            label={statusLabel}
            variant="soft"
            size="xs"
          />
        </div>
      </div>
      <div className="sol-detail-grid">
        {solicitud.resultadoInforme && (
          <div className="sol-detail-item">
            <span className="sol-detail-item__label">
              <CheckCircle
                size={11}
                style={{ display: 'inline', marginRight: 4 }}
              />{' '}
              Resultado
            </span>
            <span className="sol-detail-item__value">
              <strong>{solicitud.resultadoInforme}</strong>
            </span>
          </div>
        )}
        {solicitud.costoMateriales != null && (
          <div className="sol-detail-item">
            <span className="sol-detail-item__label">
              <DollarSign
                size={11}
                style={{ display: 'inline', marginRight: 4 }}
              />{' '}
              Materiales
            </span>
            <span className="sol-detail-item__value">
              ${solicitud.costoMateriales.toFixed(2)}
            </span>
          </div>
        )}
        {solicitud.costoManoObra != null && (
          <div className="sol-detail-item">
            <span className="sol-detail-item__label">
              <DollarSign
                size={11}
                style={{ display: 'inline', marginRight: 4 }}
              />{' '}
              Mano de Obra
            </span>
            <span className="sol-detail-item__value">
              ${solicitud.costoManoObra.toFixed(2)}
            </span>
          </div>
        )}
        {solicitud.costoTotal != null && (
          <div className="sol-detail-item">
            <span className="sol-detail-item__label">Costo Total Estimado</span>
            <span
              className="sol-detail-item__value"
              style={{ fontWeight: 700, color: 'var(--accent)' }}
            >
              ${solicitud.costoTotal.toFixed(2)}
            </span>
          </div>
        )}
        {solicitud.motivoRechazo && (
          <div className="sol-detail-item sol-detail-item--full">
            <span className="sol-detail-item__label" style={{ color: '#ef4444' }}>
              Motivo de Rechazo
            </span>
            <span className="sol-detail-item__value">
              {solicitud.motivoRechazo}
            </span>
          </div>
        )}
      </div>

      {sheetModalOpen && (
        <TechnicalFeasibilitySheetModal
          isOpen={sheetModalOpen}
          onClose={() => setSheetModalOpen(false)}
          solicitud={solicitud}
        />
      )}

      {signedPreviewOpen && solicitud.urlInformeFirmado && (
        <SignedInspectionReportPreviewModal
          isOpen={signedPreviewOpen}
          onClose={() => setSignedPreviewOpen(false)}
          signedReportUrl={solicitud.urlInformeFirmado}
          solicitudNumero={solicitud.solicitudNumero}
        />
      )}
    </Card>
  );
};
