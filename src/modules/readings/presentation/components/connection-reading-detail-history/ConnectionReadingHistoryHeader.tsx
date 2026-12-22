import React from 'react';
import {
  Camera,
  Coins,
  Droplets,
  Gauge,
  History,
  RefreshCw,
  RotateCcw
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import { NumberFormatter } from '@/shared/utils/formatters/NumberFormatter';
import type {
  ConnectionReadingDetailHistoryQuery,
  ConnectionReadingDetailSummary
} from '../../../domain/models/ConnectionReadingDetailHistory';

export interface ConnectionReadingHistoryHeaderProps {
  summary: ConnectionReadingDetailSummary | null;
  lastExecutedQuery: ConnectionReadingDetailHistoryQuery | null;
  isLoading: boolean;
  canRefresh: boolean;
  canReset: boolean;
  onRefresh: () => void;
  onReset: () => void;
}

/**
 * ConnectionReadingHistoryHeader — Anchored `PageLayout.header`
 *
 * SOLID:
 * - SRP: Renders page identity, range KPI chips, and refresh/reset actions.
 */
export const ConnectionReadingHistoryHeader: React.FC<
  ConnectionReadingHistoryHeaderProps
> = ({
  summary,
  lastExecutedQuery,
  isLoading,
  canRefresh,
  canReset,
  onRefresh,
  onReset
}) => {
  return (
    <header className="crdh-header">
      <div className="crdh-header__left">
        <div className="crdh-header__icon" aria-hidden="true">
          <History size={18} />
        </div>

        <div className="crdh-header__titles">
          <div className="crdh-header__title-line">
            <h1 className="crdh-header__title">
              Historial Detallado de Lecturas
            </h1>
            {lastExecutedQuery && (
              <ColorChip
                label={`${lastExecutedQuery.cadastralKey} · ${lastExecutedQuery.fromMonth} → ${lastExecutedQuery.toMonth}`}
                color="var(--palette-sky)"
                variant="soft"
                size="xs"
              />
            )}
          </div>
          <p className="crdh-header__subtitle">
            Consulta trazabilidad completa por acometida: consumos, evidencias fotográficas, GPS, observaciones y auditoría de cambios.
          </p>
        </div>
      </div>

      <div className="crdh-header__right">
        {summary && (
          <div
            className="crdh-header__kpis"
            role="group"
            aria-label="Indicadores del rango consultado"
          >
            <Tooltip
              content="Cantidad de lecturas encontradas en el periodo"
              position="bottom"
              followCursor={false}
              themeColor="slate"
            >
              <ColorChip
                label={`${summary.totalReadings} lectura${summary.totalReadings === 1 ? '' : 's'}`}
                color="var(--palette-slate)"
                variant="soft"
                size="xs"
                icon={<Gauge size={12} />}
              />
            </Tooltip>

            <Tooltip
              content={`Consumo acumulado (${NumberFormatter.format(summary.averageConsumption, 1)} m³ promedio/mes)`}
              position="bottom"
              followCursor={false}
              themeColor="sky"
            >
              <ColorChip
                label={`${NumberFormatter.format(summary.totalConsumption)} m³`}
                color="var(--palette-sky)"
                variant="soft"
                size="xs"
                icon={<Droplets size={12} />}
              />
            </Tooltip>

            <Tooltip
              content="Valor económico acumulado en el rango consultado"
              position="bottom"
              followCursor={false}
              themeColor="emerald"
            >
              <ColorChip
                label={CurrencyFormatter.format(summary.totalValue)}
                color="var(--palette-emerald)"
                variant="soft"
                size="xs"
                icon={<Coins size={12} />}
              />
            </Tooltip>

            <Tooltip
              content={`${summary.totalPhotos} fotografía(s) de respaldo en el rango`}
              position="bottom"
              followCursor={false}
              themeColor="indigo"
            >
              <ColorChip
                label={`${summary.totalPhotos} foto${summary.totalPhotos === 1 ? '' : 's'}`}
                color="var(--palette-indigo)"
                variant="soft"
                size="xs"
                icon={<Camera size={12} />}
              />
            </Tooltip>
          </div>
        )}

        <div className="crdh-header__actions">
          {canReset && (
            <Tooltip
              content="Reiniciar consulta y filtros"
              position="bottom"
              followCursor={false}
              themeColor="slate"
            >
              <Button
                type="button"
                variant="outline"
                color="slate"
                size="xs"
                leftIcon={<RotateCcw size={13} />}
                onClick={onReset}
                disabled={isLoading}
              >
                Limpiar
              </Button>
            </Tooltip>
          )}

          <Tooltip
            content="Recargar consulta actual"
            position="bottom"
            followCursor={false}
            themeColor="info"
          >
            <Button
              type="button"
              variant="outline"
              size="xs"
              iconOnly
              circle
              onClick={onRefresh}
              disabled={!canRefresh || isLoading}
              leftIcon={
                <RefreshCw
                  size={14}
                  className={isLoading ? 'crdh-spin' : undefined}
                />
              }
              aria-label="Actualizar historial de lecturas"
            />
          </Tooltip>
        </div>
      </div>
    </header>
  );
};
