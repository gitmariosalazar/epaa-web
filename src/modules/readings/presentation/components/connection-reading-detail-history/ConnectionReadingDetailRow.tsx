import React, { useCallback } from 'react';
import {
  ArrowRight,
  Calendar,
  Camera,
  Droplets,
  EditIcon,
  Eye,
  History,
  MapPin,
  MessageSquareText,
  UserCheck
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { CreatedAtCell } from '@/shared/presentation/components/Timeline';
import type { Column } from '@/shared/presentation/components/Table/DataList';
import { getNoveltyColor } from '@/shared/presentation/utils/colors/novelties.colors';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import { NumberFormatter } from '@/shared/utils/formatters/NumberFormatter';
import type { ConnectionReadingDetail } from '../../../domain/models/ConnectionReadingDetailHistory';
import {
  buildGoogleMapsUrl,
  formatMonthTitle
} from '../../config/connectionReadingDetailHistoryConfig';
import type { ConnectionReadingDetailTab } from './ConnectionReadingDetailModal';

export interface ConnectionReadingDetailRowProps {
  record: ConnectionReadingDetail;
  visibleColumns: Column<ConnectionReadingDetail>[];
  onInspect: (
    record: ConnectionReadingDetail,
    initialTab?: ConnectionReadingDetailTab
  ) => void;
  onEdit?: (record: ConnectionReadingDetail) => void;
}

/**
 * ConnectionReadingDetailRow — Presentational row rendered inside `DataList`
 *
 * SOLID:
 * - SRP: Renders one detailed monthly reading card/row with period, timestamp,
 *        readings/consumption, economic value, novelty, evidence/GPS counters,
 *        and inspect action.
 * - DIP: Emits `onInspect` without knowing about modal state.
 */
export const ConnectionReadingDetailRow: React.FC<
  ConnectionReadingDetailRowProps
> = ({ record, visibleColumns, onInspect, onEdit }) => {
  const visibleIds = new Set(
    visibleColumns.map((col, idx) =>
      col.id || (typeof col.accessor === 'string' ? String(col.accessor) : `col-${idx}`)
    )
  );

  const showReadingDate = visibleIds.has('readingDate');
  const showConsumption = visibleIds.has('consumption');
  const showValue = visibleIds.has('readingValue');
  const showObservation = visibleIds.has('observation');
  const showEvidence = visibleIds.has('evidence');

  const rowGridColumns = [
    'minmax(175px, 1.2fr)',
    showReadingDate ? 'minmax(168px, 1.15fr)' : null,
    showConsumption ? 'minmax(185px, 1.25fr)' : null,
    showValue ? 'minmax(100px, 0.7fr)' : null,
    showObservation ? 'minmax(130px, 0.9fr)' : null,
    showEvidence ? 'minmax(175px, 1.15fr)' : null,
    '96px'
  ]
    .filter(Boolean)
    .join(' ');

  const noveltyLabel = record.observation?.trim() || 'NORMAL';
  const noveltyColor = getNoveltyColor(noveltyLabel);
  const periodTitle = formatMonthTitle(
    record.readingMonthName,
    record.readingYear
  );

  const handleOpen = useCallback(() => {
    onInspect(record, 'overview');
  }, [record, onInspect]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onInspect(record, 'overview');
      }
    },
    [record, onInspect]
  );

  const handleActionClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onInspect(record, 'overview');
    },
    [record, onInspect]
  );

  const handleEditClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onEdit?.(record);
    },
    [record, onEdit]
  );

  const handleOpenPhotos = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onInspect(record, 'photos');
    },
    [record, onInspect]
  );

  const handleOpenObservations = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onInspect(record, 'observations');
    },
    [record, onInspect]
  );

  const handleOpenAudit = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onInspect(record, 'audit');
    },
    [record, onInspect]
  );

  const handleOpenMaps = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!record.locationReading) return;
      window.open(
        buildGoogleMapsUrl(
          record.locationReading.lat,
          record.locationReading.lng
        ),
        '_blank',
        'noopener,noreferrer'
      );
    },
    [record.locationReading]
  );

  return (
    <article
      className="crdh-row"
      style={
        {
          '--crdh-accent': noveltyColor,
          '--crdh-row-cols': rowGridColumns
        } as React.CSSProperties
      }
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Ver detalle de lectura ${periodTitle}`}
    >
      {/* Period & Code */}
      <div className="crdh-row__period">
        <div className="crdh-row__period-avatar" aria-hidden="true">
          <Calendar size={15} />
        </div>
        <div className="crdh-row__period-text">
          <span className="crdh-row__period-title">{periodTitle}</span>
          <span className="crdh-row__period-sub">
            {record.readingMonth}
            {record.readingCode ? ` · ${record.readingCode}` : ` · #${record.readingId}`}
          </span>
        </div>
      </div>

      {/* Reading Date & Creator */}
      {showReadingDate && (
        <div className="crdh-row__cell crdh-row__cell--stack" onClick={(e) => e.stopPropagation()}>
          <CreatedAtCell
            date={record.readingDate}
            createdBy={record.createdBy?.fullName}
            prefixLabel="Lectura tomada"
            size="xs"
          />
          {record.createdBy && (
            <span className="crdh-row__creator" title={record.createdBy.fullName}>
              <UserCheck size={11} />
              {record.createdBy.fullName || record.createdBy.username}
            </span>
          )}
        </div>
      )}

      {/* Readings & Consumption */}
      {showConsumption && (
        <div className="crdh-row__cell crdh-row__cell--stack">
          <div className="crdh-row__meter-pair">
            <span className="crdh-row__meter-val">
              {NumberFormatter.format(record.previousReading)}
            </span>
            <ArrowRight size={11} className="crdh-row__meter-arrow" />
            <span className="crdh-row__meter-val crdh-row__meter-val--curr">
              {NumberFormatter.format(record.currentReading)}
            </span>
            <span className="crdh-row__meter-unit">m³</span>
          </div>
          <ColorChip
            label={`Consumo: ${NumberFormatter.format(record.consumption)} m³`}
            color={noveltyColor}
            variant="soft"
            size="xs"
            icon={<Droplets size={11} />}
          />
        </div>
      )}

      {/* Economic Value */}
      {showValue && (
        <div className="crdh-row__cell crdh-row__cell--value">
          <span className="crdh-row__currency">
            {CurrencyFormatter.format(record.readingValue)}
          </span>
        </div>
      )}

      {/* Novelty */}
      {showObservation && (
        <div className="crdh-row__cell">
          <ColorChip
            label={noveltyLabel}
            color={noveltyColor}
            variant="soft"
            size="xs"
            withDot
          />
        </div>
      )}

      {/* Evidence, Observations, Updates, GPS */}
      {showEvidence && (
        <div
          className="crdh-row__evidence"
          onClick={(e) => e.stopPropagation()}
        >
          <Tooltip
            content={
              record.photos.length > 0
                ? `Ver ${record.photos.length} fotografía(s) adjunta(s)`
                : 'Sin fotografías (clic para revisar)'
            }
            position="top"
            followCursor={false}
            themeColor={record.photos.length > 0 ? 'emerald' : 'slate'}
          >
            <ColorChip
              label={String(record.photos.length)}
              color={
                record.photos.length > 0
                  ? 'var(--palette-emerald)'
                  : 'var(--palette-slate)'
              }
              variant={record.photos.length > 0 ? 'soft' : 'ghost'}
              size="xs"
              icon={<Camera size={11} />}
              onClick={handleOpenPhotos}
            />
          </Tooltip>

          <Tooltip
            content={
              record.observations.length > 0
                ? `Ver ${record.observations.length} observación(es) detallada(s)`
                : 'Sin observaciones detalladas (clic para revisar)'
            }
            position="top"
            followCursor={false}
            themeColor={record.observations.length > 0 ? 'amber' : 'slate'}
          >
            <ColorChip
              label={String(record.observations.length)}
              color={
                record.observations.length > 0
                  ? 'var(--palette-amber)'
                  : 'var(--palette-slate)'
              }
              variant={record.observations.length > 0 ? 'soft' : 'ghost'}
              size="xs"
              icon={<MessageSquareText size={11} />}
              onClick={handleOpenObservations}
            />
          </Tooltip>

          <Tooltip
            content={
              record.updatedBy.length > 0
                ? `Ver auditoría (${record.updatedBy.length} actualización(es))`
                : 'Ver auditoría de creación'
            }
            position="top"
            followCursor={false}
            themeColor={record.updatedBy.length > 0 ? 'purple' : 'slate'}
          >
            <ColorChip
              label={String(record.updatedBy.length)}
              color={
                record.updatedBy.length > 0
                  ? 'var(--palette-purple)'
                  : 'var(--palette-slate)'
              }
              variant={record.updatedBy.length > 0 ? 'soft' : 'ghost'}
              size="xs"
              icon={<History size={11} />}
              onClick={handleOpenAudit}
            />
          </Tooltip>

          {record.locationReading && (
            <Tooltip
              content={`Abrir en Google Maps (${record.locationReading.lat.toFixed(6)}, ${record.locationReading.lng.toFixed(6)})`}
              position="top"
              followCursor={false}
              themeColor="sky"
            >
              <ColorChip
                label="GPS"
                color="var(--palette-sky)"
                variant="soft"
                size="xs"
                icon={<MapPin size={11} />}
                onClick={handleOpenMaps}
              />
            </Tooltip>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="crdh-row__actions" onClick={(e) => e.stopPropagation()}>
        <Tooltip
          content="Ver detalle completo, fotos y auditoría"
          position="top"
          followCursor={false}
          themeColor="info"
        >
          <Button
            type="button"
            variant="outline"
            color="info"
            size="xs"
            iconOnly
            circle
            leftIcon={<Eye size={14} />}
            onClick={handleActionClick}
            aria-label={`Inspeccionar lectura ${periodTitle}`}
          />
        </Tooltip>
        {onEdit && (
          <Tooltip
            content={`Editar lectura de ${periodTitle}`}
            position="top"
            followCursor={false}
            themeColor="warning"
          >
            <Button
              type="button"
              variant="outline"
              color="warning"
              size="xs"
              iconOnly
              circle
              leftIcon={<EditIcon size={14} />}
              onClick={handleEditClick}
              aria-label={`Editar lectura ${periodTitle}`}
            />
          </Tooltip>
        )}
      </div>
    </article>
  );
};
