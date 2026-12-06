import React from 'react';
import { Award, Calendar, FileText, ShieldOff } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type { BenefitRecordResponseDto } from '../../domain/dto/benefit-process.dto';
import {
  BenefitRecordStatusBadge,
  BenefitTypeBadge,
} from './BenefitStatusBadge';
import { formatBenefitOnlyDate } from '../config/benefitProcessConfig';
import '../styles/BenefitProcess.css';
import '../styles/BenefitRecordsTimeline.css';

interface BenefitRecordsTimelineProps {
  records: BenefitRecordResponseDto[];
  onRevoke?: (record: BenefitRecordResponseDto) => void;
}

export const BenefitRecordsTimeline: React.FC<BenefitRecordsTimelineProps> = ({
  records,
  onRevoke,
}) => {
  if (records.length === 0) {
    return (
      <div className="bp-empty-box">
        Esta acometida aún no registra beneficios sociales en{' '}
        <code>public.acometida_beneficio</code>.
      </div>
    );
  }

  return (
    <div className="bp-timeline">
      {records.map((rec) => {
        const isActive = rec.status.toUpperCase() === 'ACTIVO';
        const itemModifier = isActive
          ? rec.benefitTypeCode === 'DISCAPACIDAD'
            ? 'bp-records-timeline__item--discapacidad'
            : 'bp-records-timeline__item--tercera-edad'
          : 'bp-records-timeline__item--inactive';
        return (
          <div
            key={rec.benefitId}
            className={`bp-timeline-item ${itemModifier}`}
          >
            <div className="bp-records-timeline__header">
              <div className="bp-records-timeline__title-group">
                <Award size={14} />
                <span className="bp-timeline-item__top">
                  {rec.benefitTypeName}
                </span>
                <BenefitTypeBadge type={rec.benefitTypeCode} />
                <BenefitRecordStatusBadge status={rec.status} />
              </div>
              {isActive && onRevoke && (
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => onRevoke(rec)}
                  leftIcon={<ShieldOff size={12} />}
                >
                  Revocar
                </Button>
              )}
            </div>

            <span className="bp-timeline-item__comment">
              Beneficiario: <strong>{rec.clientName}</strong> ({rec.clientId})
              {rec.resolutionNumber
                ? ` · Resolución/Trámite: ${rec.resolutionNumber}`
                : ''}
            </span>

            {rec.benefitTypeCode === 'DISCAPACIDAD' && (
              <span className="bp-timeline-item__comment">
                Carnet CONADIS/MSP: <strong>{rec.conadisCard ?? '—'}</strong> ·
                Grado:{' '}
                <strong>
                  {rec.disabilityPercentage !== null
                    ? `${rec.disabilityPercentage}%`
                    : '—'}
                </strong>
              </span>
            )}

            <span className="bp-timeline-item__date">
              <Calendar
                size={11}
                className="bp-records-timeline__meta-icon"
              />
              Inicio: {formatBenefitOnlyDate(rec.startDate)}
              {rec.expirationDate
                ? ` · Vencimiento: ${formatBenefitOnlyDate(rec.expirationDate)}`
                : ' · Vitalicio'}
              {rec.endDate
                ? ` · Fin: ${formatBenefitOnlyDate(rec.endDate)} (${rec.terminationReason ?? 'Revocado'})`
                : ''}
            </span>

            {rec.supportDocumentName && (
              <span className="bp-timeline-item__date">
                <FileText
                  size={11}
                  className="bp-records-timeline__meta-icon"
                />
                Respaldo: {rec.supportDocumentName}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
};
