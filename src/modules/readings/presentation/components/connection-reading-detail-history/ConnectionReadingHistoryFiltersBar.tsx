import React, { useCallback } from 'react';
import {
  Camera,
  Gauge,
  Hash,
  History,
  IdCard,
  MapPin,
  MessageSquareText,
  RotateCcw,
  Search,
  User
} from 'lucide-react';
import { Input } from '@/shared/presentation/components/Input/Input';
import { DatePicker } from '@/shared/presentation/components/DatePicker';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import type {
  ConnectionReadingDetailHistoryQuery,
  ConnectionReadingDetailLocalFilters,
  ConnectionReadingDetailSummary
} from '../../../domain/models/ConnectionReadingDetailHistory';
import { MONTH_RANGE_PRESETS } from '../../config/connectionReadingDetailHistoryConfig';

export interface ConnectionReadingHistoryFiltersBarProps {
  query: ConnectionReadingDetailHistoryQuery;
  summary: ConnectionReadingDetailSummary | null;
  localFilters: ConnectionReadingDetailLocalFilters;
  hasLocalFilters: boolean;
  isLoading: boolean;
  onCadastralKeyChange: (value: string) => void;
  onFromMonthChange: (value: string) => void;
  onToMonthChange: (value: string) => void;
  onApplyPreset: (range: { fromMonth: string; toMonth: string }) => void;
  onSubmit: () => void;
  onLocalSearchChange: (value: string) => void;
  onToggleOnlyWithPhotos: () => void;
  onToggleOnlyWithObservations: () => void;
  onToggleOnlyWithUpdates: () => void;
  onClearLocalFilters: () => void;
}

/**
 * ConnectionReadingHistoryFiltersBar — Anchored `PageLayout.filters`
 *
 * Combines primary gateway query inputs (`cadastralKey`, `fromMonth`, `toMonth`
 * with `DatePicker view="month"`), quick period presets, connection identity
 * strip, and instant local refinement chips.
 */
export const ConnectionReadingHistoryFiltersBar: React.FC<
  ConnectionReadingHistoryFiltersBarProps
> = ({
  query,
  summary,
  localFilters,
  hasLocalFilters,
  isLoading,
  onCadastralKeyChange,
  onFromMonthChange,
  onToMonthChange,
  onApplyPreset,
  onSubmit,
  onLocalSearchChange,
  onToggleOnlyWithPhotos,
  onToggleOnlyWithObservations,
  onToggleOnlyWithUpdates,
  onClearLocalFilters
}) => {
  const handleFormSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      onSubmit();
    },
    [onSubmit]
  );

  return (
    <div className="crdh-filters-wrapper">
      <form
        className="crdh-query-card"
        onSubmit={handleFormSubmit}
        aria-label="Consulta de historial detallado de lecturas por acometida"
      >
        <div className="crdh-query-card__fields">
          <div className="crdh-query-card__field crdh-query-card__field--key">
            <Input
              label="Clave Catastral"
              size="small"
              value={query.cadastralKey}
              onChange={(e) => onCadastralKeyChange(e.target.value)}
              placeholder="Ej. 14-293"
              leftIcon={<Hash size={14} />}
              required
              disabled={isLoading}
            />
          </div>

          <div className="crdh-query-card__field crdh-query-card__field--month">
            <DatePicker
              label="Mes Inicial"
              view="month"
              size="small"
              value={query.fromMonth}
              onChange={onFromMonthChange}
              maxDate={query.toMonth || undefined}
              required
              disabled={isLoading}
            />
          </div>

          <div className="crdh-query-card__field crdh-query-card__field--month">
            <DatePicker
              label="Mes Final"
              view="month"
              size="small"
              value={query.toMonth}
              onChange={onToMonthChange}
              minDate={query.fromMonth || undefined}
              required
              disabled={isLoading}
            />
          </div>

          <div className="crdh-query-card__presets">
            <span className="crdh-query-card__presets-label">Rango rápido</span>
            <div className="crdh-query-card__presets-row">
              {MONTH_RANGE_PRESETS.map((preset) => {
                const target = preset.resolve();
                const isActive =
                  query.fromMonth === target.fromMonth &&
                  query.toMonth === target.toMonth;
                return (
                  <Tooltip
                    key={preset.id}
                    content={preset.description}
                    position="top"
                    followCursor={false}
                    themeColor="sky"
                  >
                    <ColorChip
                      label={preset.label}
                      color="var(--palette-sky)"
                      variant={isActive ? 'solid' : 'soft'}
                      size="xs"
                      onClick={() => onApplyPreset(target)}
                      disabled={isLoading}
                    />
                  </Tooltip>
                );
              })}
            </div>
          </div>

          <div className="crdh-query-card__submit">
            <Button
              type="submit"
              variant="primary"
              color="primary"
              size="sm"
              leftIcon={<Search size={14} />}
              isLoading={isLoading}
              disabled={isLoading || !query.cadastralKey.trim()}
            >
              Consultar
            </Button>
          </div>
        </div>
      </form>

      {summary && (
        <div className="crdh-context-strip">
          <div className="crdh-connection-meta">
            <span className="crdh-connection-meta__item crdh-connection-meta__item--primary">
              <User size={13} />
              <strong>{summary.clientName || 'Cliente sin nombre'}</strong>
            </span>
            {summary.cardId && (
              <span className="crdh-connection-meta__item">
                <IdCard size={13} />
                {summary.cardId}
              </span>
            )}
            {summary.meterNumber && (
              <span className="crdh-connection-meta__item">
                <Gauge size={13} />
                Medidor: <strong>{summary.meterNumber}</strong>
              </span>
            )}
            {summary.address && (
              <span
                className="crdh-connection-meta__item crdh-connection-meta__item--address"
                title={summary.address}
              >
                <MapPin size={13} />
                {summary.address}
              </span>
            )}
          </div>

          <div className="crdh-local-filters">
            <div className="crdh-local-filters__search">
              <Input
                size="small"
                value={localFilters.search}
                onChange={(e) => onLocalSearchChange(e.target.value)}
                placeholder="Filtrar mes, novedad, lecturista..."
                leftIcon={<Search size={13} />}
                aria-label="Filtrar resultados cargados"
              />
            </div>

            <div className="crdh-local-filters__chips">
              <Tooltip
                content="Mostrar solo lecturas con fotografías"
                position="top"
                followCursor={false}
                themeColor="emerald"
              >
                <ColorChip
                  label={`Con fotos (${summary.totalPhotos})`}
                  color="var(--palette-emerald)"
                  variant={localFilters.onlyWithPhotos ? 'solid' : 'soft'}
                  size="xs"
                  icon={<Camera size={11} />}
                  onClick={onToggleOnlyWithPhotos}
                />
              </Tooltip>

              <Tooltip
                content="Mostrar solo lecturas con observaciones registradas"
                position="top"
                followCursor={false}
                themeColor="amber"
              >
                <ColorChip
                  label={`Con obs. (${summary.totalObservations})`}
                  color="var(--palette-amber)"
                  variant={localFilters.onlyWithObservations ? 'solid' : 'soft'}
                  size="xs"
                  icon={<MessageSquareText size={11} />}
                  onClick={onToggleOnlyWithObservations}
                />
              </Tooltip>

              <Tooltip
                content="Mostrar solo lecturas que tuvieron actualizaciones"
                position="top"
                followCursor={false}
                themeColor="purple"
              >
                <ColorChip
                  label={`Actualizadas (${summary.totalUpdates})`}
                  color="var(--palette-purple)"
                  variant={localFilters.onlyWithUpdates ? 'solid' : 'soft'}
                  size="xs"
                  icon={<History size={11} />}
                  onClick={onToggleOnlyWithUpdates}
                />
              </Tooltip>

              {hasLocalFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  color="warning"
                  size="xs"
                  leftIcon={<RotateCcw size={12} />}
                  onClick={onClearLocalFilters}
                >
                  Restablecer
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
