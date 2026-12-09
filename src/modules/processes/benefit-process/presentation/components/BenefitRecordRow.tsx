import React from 'react';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  Calendar,
  ExternalLink,
  Hash,
  ShieldOff,
  UserCheck
} from 'lucide-react';
import type { BenefitRecordResponseDto } from '../../domain/dto/benefit-process.dto';
import {
  formatBenefitConadisSummary,
  getBenefitRecordResolutionLabel,
  isBenefitRecordActive
} from '../config/benefitRecordsConfig';
import { formatBenefitOnlyDate } from '../config/benefitProcessConfig';
import {
  BenefitRecordStatusBadge,
  BenefitTypeBadge
} from './BenefitStatusBadge';

export interface BenefitRecordRowProps {
  record: BenefitRecordResponseDto;
  onOpenRequest: (requestId: string) => void;
  onRevoke: (record: BenefitRecordResponseDto) => void;
}

/**
 * BenefitRecordRow
 *
 * Pure presentational row rendered inside `DataList` for each benefit record.
 * SOLID (SRP + DIP): Emits `onOpenRequest` and `onRevoke` callbacks without
 * knowing about router internals or modal state.
 */
export const BenefitRecordRow: React.FC<BenefitRecordRowProps> = ({
  record,
  onOpenRequest,
  onRevoke
}) => {
  const resolutionLabel = getBenefitRecordResolutionLabel(record);
  const conadisSummary = formatBenefitConadisSummary(record);
  const canRevoke = isBenefitRecordActive(record);

  return (
    <article className="bp-records-row">
      <div className="bp-records-row__cell">
        <span className="bp-records-row__conn-pill">
          <Hash size={11} />
          {record.connectionId}
        </span>
      </div>

      <div className="bp-records-row__cell">
        <span
          className="bp-records-row__primary"
          title={record.clientName || record.clientId}
        >
          <UserCheck size={13} className="bp-records-row__sub-icon" />
          {record.clientName || record.clientId}
        </span>
        <span className="bp-records-row__sub">{record.clientId}</span>
      </div>

      <div className="bp-records-row__cell">
        <BenefitTypeBadge type={record.benefitTypeCode} />
      </div>

      <div className="bp-records-row__cell">
        {record.requestId ? (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => onOpenRequest(record.requestId!)}
            rightIcon={<ExternalLink size={11} />}
            className="bp-records-row__req-btn"
          >
            {resolutionLabel}
          </Button>
        ) : (
          <span className="bp-records-row__resolution" title={resolutionLabel}>
            {resolutionLabel}
          </span>
        )}
      </div>

      <div className="bp-records-row__cell">
        <span
          className={
            record.benefitTypeCode === 'DISCAPACIDAD'
              ? 'bp-records-row__conadis'
              : 'bp-records-row__sub'
          }
          title={conadisSummary}
        >
          {conadisSummary}
        </span>
      </div>

      <div className="bp-records-row__cell">
        <span className="bp-records-row__date">
          <Calendar size={11} />
          Inicio: {formatBenefitOnlyDate(record.startDate)}
        </span>
        {record.expirationDate && (
          <span className="bp-records-row__sub">
            Vence: {formatBenefitOnlyDate(record.expirationDate)}
          </span>
        )}
        {record.endDate && (
          <span
            className="bp-records-row__sub"
            title={record.terminationReason ?? 'Revocado'}
          >
            Fin: {formatBenefitOnlyDate(record.endDate)} (
            {record.terminationReason ?? 'Revocado'})
          </span>
        )}
      </div>

      <div className="bp-records-row__cell">
        <BenefitRecordStatusBadge status={record.status} />
      </div>

      <div className="bp-records-row__action">
        {canRevoke ? (
          <Button
            type="button"
            size="xs"
            variant="outline"
            color="error"
            onClick={() => onRevoke(record)}
            leftIcon={<ShieldOff size={12} />}
          >
            Revocar
          </Button>
        ) : (
          <span className="bp-records-row__sub">—</span>
        )}
      </div>
    </article>
  );
};
