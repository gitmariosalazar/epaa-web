import React, { useMemo } from 'react';
import { Globe } from 'lucide-react';
import type { SectorValvesSummaryResponse } from '../../../domain/models/HydraulicGis';
import { HydraulicSectorSummaryPolicy } from '../../../domain/services/HydraulicSectorSummaryPolicy';
import gisStyles from './HydraulicGisControlPanel.module.css';

export type SectorSummaryListVariant = 'compact' | 'detailed';

export interface SectorSummaryListProps {
  readonly sectorSummaries: readonly SectorValvesSummaryResponse[];
  readonly selectedSector: string | null;
  readonly onSelectSector: (sector: string | null) => void;
  readonly variant?: SectorSummaryListVariant;
}

/**
 * Single Responsibility presentation component for rendering the interactive
 * hydraulic sector summary list, including an explicit "Ver todos" option.
 */
export const SectorSummaryList: React.FC<SectorSummaryListProps> = ({
  sectorSummaries,
  selectedSector,
  onSelectSector,
  variant = 'compact'
}) => {
  const aggregate = useMemo(
    () => HydraulicSectorSummaryPolicy.computeAggregate(sectorSummaries),
    [sectorSummaries]
  );

  if (sectorSummaries.length === 0) {
    return null;
  }

  const isDetailed = variant === 'detailed';
  const isAllSelected = selectedSector === null;

  return (
    <div
      className={`${gisStyles.section} ${isDetailed ? gisStyles.sectionFill : ''}`.trim()}
    >
      <div className={gisStyles.sectionHeaderRow}>
        <span className={gisStyles.sectionLabel}>
          Resumen por sector ({aggregate.sectorCount})
        </span>
        {!isAllSelected && (
          <button
            type="button"
            className={gisStyles.sectionActionBtn}
            onClick={() => onSelectSector(null)}
            title="Quitar filtro de sector y mostrar todos los sectores en el mapa"
          >
            Ver todos
          </button>
        )}
      </div>

      <div
        className={`${gisStyles.sectorList} ${isDetailed ? gisStyles.sectorListModal : ''}`.trim()}
      >
        <button
          type="button"
          className={`${gisStyles.sectorItem} ${gisStyles.sectorItemAll} ${isAllSelected ? gisStyles.sectorItemActive : ''} ${isDetailed ? gisStyles.sectorItemDetailed : ''}`.trim()}
          onClick={() => onSelectSector(null)}
          title={`Mostrar todos los sectores | Polígonos: ${aggregate.polygonZones}/${aggregate.totalZones} | Reguladoras: ${aggregate.totalRegulatingValves} | Control: ${aggregate.totalControlValves}`}
        >
          <span className={gisStyles.sectorNameWrap}>
            <Globe size={12} className={gisStyles.allSectorsIcon} aria-hidden="true" />
            {isDetailed ? (
              <span className={gisStyles.sectorInfoStack}>
                <span className={gisStyles.sectorName}>
                  Ver todos los sectores
                </span>
                <span className={gisStyles.sectorSubtext}>
                  Polígonos: {aggregate.polygonZones}/{aggregate.totalZones} ·{' '}
                  {aggregate.sectorCount} sectores activos
                </span>
              </span>
            ) : (
              <span className={gisStyles.sectorName}>Ver todos</span>
            )}
          </span>
          <span className={gisStyles.sectorBadges}>
            <span>{aggregate.totalRegulatingValves}R</span>
            <span>·</span>
            <span>{aggregate.totalControlValves}C</span>
          </span>
        </button>

        {sectorSummaries.map((item) => {
          const isSelected = selectedSector === item.sector;
          const diameterDetail = isDetailed
            ? HydraulicSectorSummaryPolicy.formatRegulatingDiameterDetail(
                item.regulatingByDiameter
              )
            : '';

          return (
            <button
              key={item.sector}
              type="button"
              className={`${gisStyles.sectorItem} ${isSelected ? gisStyles.sectorItemActive : ''} ${isDetailed ? gisStyles.sectorItemDetailed : ''}`.trim()}
              onClick={() => onSelectSector(isSelected ? null : item.sector)}
              title={`Polígonos: ${item.polygonZones}/${item.totalZones} | Reguladoras: ${item.totalRegulatingValves} | Control: ${item.totalControlValves}`}
            >
              <span className={gisStyles.sectorNameWrap}>
                <span
                  className={gisStyles.colorDot}
                  style={{ backgroundColor: item.colorMarker }}
                />
                {isDetailed ? (
                  <span className={gisStyles.sectorInfoStack}>
                    <span className={gisStyles.sectorName}>{item.sector}</span>
                    <span className={gisStyles.sectorSubtext}>
                      Polígonos: {item.polygonZones}/{item.totalZones}
                      {diameterDetail ? ` · ${diameterDetail}` : ''}
                    </span>
                  </span>
                ) : (
                  <span className={gisStyles.sectorName}>{item.sector}</span>
                )}
              </span>
              <span className={gisStyles.sectorBadges}>
                <span>{item.totalRegulatingValves}R</span>
                <span>·</span>
                <span>{item.totalControlValves}C</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
