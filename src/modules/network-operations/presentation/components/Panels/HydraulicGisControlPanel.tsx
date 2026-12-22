import React, { useState } from 'react';
import {
  Home,
  Layers,
  Map as MapIcon,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Unlock
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Select } from '@/shared/presentation/components/Input/Select';
import type {
  HydraulicLayersVisibility,
  HydraulicMapLayerCounts,
  SectorValvesSummaryResponse
} from '../../../domain/models/HydraulicGis';
import type { MapDisplayMode } from '../../../domain/models/HydraulicSimulation';
import { HydraulicGisPanelShell } from './HydraulicGisPanelShell';
import { HydraulicGisModalWorkspace } from './HydraulicGisModalWorkspace';
import { SectorSummaryList } from './SectorSummaryList';
import shellStyles from './HydraulicGisPanelShell.module.css';
import panelStyles from './ScadaPanels.module.css';
import gisStyles from './HydraulicGisControlPanel.module.css';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';

export interface HydraulicGisControlPanelProps {
  readonly mapDisplayMode: MapDisplayMode;
  readonly onChangeMapDisplayMode: (mode: MapDisplayMode) => void;
  readonly visibility: HydraulicLayersVisibility;
  readonly showTanksLayer: boolean;
  readonly showDmaCoverageLayer: boolean;
  readonly showAffectedZonesLayer: boolean;
  readonly onlyAffectedZones: boolean;
  readonly showAffectedConnectionsOnMap: boolean;
  readonly tanksCount: number;
  readonly dmaCoverageCount: number;
  readonly affectedZonesCount: number;
  readonly closedValvesCount: number;
  readonly affectedAreaHectares: number;
  readonly affectedConnectionsCount: number;
  readonly onToggleTanksLayer: () => void;
  readonly onToggleDmaCoverageLayer: () => void;
  readonly onToggleAffectedZonesLayer: () => void;
  readonly onToggleOnlyAffectedZones: () => void;
  readonly onToggleAffectedConnectionsLayer: () => void;
  readonly onOpenAllValves: () => void;
  readonly onOpenAffectedConnectionsModal: () => void;
  readonly counts: HydraulicMapLayerCounts;
  readonly sectorSummaries: readonly SectorValvesSummaryResponse[];
  readonly availableSectors: readonly string[];
  readonly availableDiametersMm: readonly number[];
  readonly selectedSector: string | null;
  readonly selectedDiameterMm: number | null;
  readonly loading: boolean;
  readonly isExpanded: boolean;
  readonly isModalOpen?: boolean;
  readonly onOpenModal?: () => void;
  readonly onCloseModal?: () => void;
  readonly onTogglePanel: () => void;
  readonly onToggleLayer: (layer: keyof HydraulicLayersVisibility) => void;
  readonly onSelectSector: (sector: string | null) => void;
  readonly onSelectDiameterMm: (diameterMm: number | null) => void;
  readonly onResetFilters: () => void;
  readonly onSearchValveCode: (code: string) => Promise<void>;
  readonly selectedElementLabel?: string | null;
  readonly modalMapPreview?: React.ReactNode;
}

const DISPLAY_MODE_OPTIONS: readonly {
  readonly value: MapDisplayMode;
  readonly label: string;
  readonly title: string;
}[] = [
    {
      value: 'all',
      label: 'Todos',
      title: 'Mostrar Tanques/Plantas, Polígonos de Zonificación y Válvulas'
    },
    {
      value: 'network_only',
      label: 'Solo Tanques',
      title: 'Mostrar únicamente Plantas de Tratamiento, Tanques y Estaciones de Bombeo'
    },
    {
      value: 'zoning_only',
      label: 'Zonificación',
      title: 'Mostrar únicamente polígonos de zonificación y válvulas'
    }
  ];

/**
 * Single Responsibility presentation panel dedicated exclusively to
 * layer visibility toggles, sector/diameter filters, and valve lookup.
 */
export const HydraulicGisControlPanel: React.FC<
  HydraulicGisControlPanelProps
> = ({
  mapDisplayMode,
  onChangeMapDisplayMode,
  visibility,
  showTanksLayer,
  showDmaCoverageLayer,
  showAffectedZonesLayer,
  onlyAffectedZones,
  showAffectedConnectionsOnMap,
  tanksCount,
  dmaCoverageCount,
  affectedZonesCount,
  closedValvesCount,
  affectedAreaHectares,
  affectedConnectionsCount,
  onToggleTanksLayer,
  onToggleDmaCoverageLayer,
  onToggleAffectedZonesLayer,
  onToggleOnlyAffectedZones,
  onToggleAffectedConnectionsLayer,
  onOpenAllValves,
  onOpenAffectedConnectionsModal,
  counts,
  sectorSummaries,
  availableSectors,
  availableDiametersMm,
  selectedSector,
  selectedDiameterMm,
  loading,
  isExpanded,
  isModalOpen = false,
  onOpenModal,
  onCloseModal,
  onTogglePanel,
  onToggleLayer,
  onSelectSector,
  onSelectDiameterMm,
  onResetFilters,
  onSearchValveCode,
  selectedElementLabel = null,
  modalMapPreview
}) => {
    const [valveSearchText, setValveSearchText] = useState<string>('');

    const hasActiveFilter =
      mapDisplayMode !== 'all' ||
      Boolean(selectedSector) ||
      selectedDiameterMm !== null ||
      !visibility.zoning ||
      !visibility.regulatingValves ||
      !visibility.controlValves ||
      !showTanksLayer ||
      showDmaCoverageLayer ||
      !showAffectedZonesLayer ||
      onlyAffectedZones;

    const totalVisible =
      counts.zoning + counts.regulatingValves + counts.controlValves;

    const visibleZoningCount =
      mapDisplayMode !== 'network_only' && visibility.zoning
        ? onlyAffectedZones && affectedZonesCount > 0
          ? showAffectedZonesLayer
            ? affectedZonesCount
            : 0
          : counts.zoning
        : 0;
    const visibleRegulatingCount =
      mapDisplayMode !== 'network_only' && visibility.regulatingValves
        ? counts.regulatingValves
        : 0;
    const visibleControlCount =
      mapDisplayMode !== 'network_only' && visibility.controlValves
        ? counts.controlValves
        : 0;
    const visibleTanksCount =
      mapDisplayMode !== 'zoning_only' && showTanksLayer ? tanksCount : 0;
    const visibleDmaCount = showDmaCoverageLayer ? dmaCoverageCount : 0;
    const totalVisibleOnMap =
      visibleZoningCount +
      visibleRegulatingCount +
      visibleControlCount +
      visibleTanksCount +
      visibleDmaCount;

    const activeModeLabel =
      DISPLAY_MODE_OPTIONS.find((opt) => opt.value === mapDisplayMode)?.label ??
      'Todos';

    const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = valveSearchText.trim();
      if (!trimmed) return;
      void onSearchValveCode(trimmed);
    };

    const showGisControls = mapDisplayMode !== 'network_only';
    const isModalMode = isModalOpen;

    const handleResetViewAndFilters = () => {
      onChangeMapDisplayMode('all');
      onResetFilters();
    };

    const modalFooter = isModalMode ? (
      <div className={shellStyles.modalFooterBar}>
        {hasActiveFilter && (
          <Button
            type="button"
            size="xs"
            variant="outline"
            leftIcon={<RotateCcw size={13} />}
            onClick={handleResetViewAndFilters}
          >
            Restablecer filtros
          </Button>
        )}
        <Button
          type="button"
          size="xs"
          variant="secondary"
          onClick={onCloseModal ?? onTogglePanel}
        >
          Cerrar
        </Button>
      </div>
    ) : undefined;

    return (
      <HydraulicGisPanelShell
        title="Capas y Filtros GIS"
        modalDescription="Configura la vista del mapa, activa capas hidráulicas, filtra por sector o diámetro y busca válvulas por código"
        icon={<Layers size={15} />}
        modalIcon={<Layers size={20} color="#ffffff" />}
        modalHeaderColor="indigo"
        modalSize="full"
        isExpanded={isExpanded}
        onToggle={onTogglePanel}
        isModalOpen={isModalOpen}
        onOpenModal={onOpenModal}
        onCloseModal={onCloseModal}
        openModalLabel="Abrir capas y filtros GIS en modal"
        overlayClassName={
          isExpanded ? panelStyles.panelExpanded : panelStyles.panelMinimized
        }
        minimizedSummary={`${totalVisible} elem.`}
        expandLabel="Maximizar capas y filtros GIS"
        collapseLabel="Minimizar capas y filtros GIS"
        headerActions={
          !isModalMode && hasActiveFilter ? (
            <Tooltip
              content="Restablecer vista y filtros GIS"
              followCursor={false}
            >
              <Button
                type="button"
                size="xs"
                variant="dashed"
                circle
                leftIcon={<RotateCcw size={12} />}
                onClick={handleResetViewAndFilters}
              />
            </Tooltip>
          ) : undefined
        }
        modalFooter={modalFooter}
      >
        {isModalMode ? (
          <HydraulicGisModalWorkspace
            layoutVariant="sidebar-map"
            primaryTitle="Capas, Filtros y Sectores"
            primaryIcon={<SlidersHorizontal size={14} />}
            primaryBadge={`${totalVisibleOnMap} visibles`}
            primaryContent={
              <>
                <div className={gisStyles.section}>
                  <span className={gisStyles.sectionLabel}>Vista del mapa</span>
                  <div
                    className={gisStyles.modeSegmented}
                    role="group"
                    aria-label="Modo de visualización de capas del mapa"
                  >
                    {DISPLAY_MODE_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        title={option.title}
                        className={`${gisStyles.modeBtn} ${mapDisplayMode === option.value ? gisStyles.modeBtnActive : ''}`}
                        onClick={() => onChangeMapDisplayMode(option.value)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {!showGisControls ? (
                  <>
                    <div className={panelStyles.sectionDivider} />
                    <div className={gisStyles.section}>
                      <span className={gisStyles.sectionLabel}>
                        Capas de Tanques
                      </span>
                      <div className={gisStyles.togglesGrid}>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${showTanksLayer ? gisStyles.toggleChipActive : ''}`}
                          onClick={onToggleTanksLayer}
                        >
                          <span>Tanques / Plantas</span>
                          <span className={gisStyles.chipCount}>
                            {tanksCount}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${showDmaCoverageLayer ? gisStyles.toggleChipActive : ''}`}
                          onClick={onToggleDmaCoverageLayer}
                        >
                          <span>Polígonos Tanques</span>
                          <span className={gisStyles.chipCount}>
                            {dmaCoverageCount}
                          </span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className={panelStyles.sectionDivider} />
                    <div className={gisStyles.section}>
                      <span className={gisStyles.sectionLabel}>
                        Capas visibles
                      </span>
                      <div className={gisStyles.togglesGrid}>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${visibility.zoning ? gisStyles.toggleChipActive : ''}`}
                          onClick={() => onToggleLayer('zoning')}
                        >
                          <span>Zonificación</span>
                          <span className={gisStyles.chipCount}>
                            {counts.zoning}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${visibility.regulatingValves ? gisStyles.toggleChipActive : ''}`}
                          onClick={() => onToggleLayer('regulatingValves')}
                        >
                          <span>Reguladoras</span>
                          <span className={gisStyles.chipCount}>
                            {counts.regulatingValves}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${visibility.controlValves ? gisStyles.toggleChipActive : ''}`}
                          onClick={() => onToggleLayer('controlValves')}
                        >
                          <span>Control</span>
                          <span className={gisStyles.chipCount}>
                            {counts.controlValves}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${showTanksLayer ? gisStyles.toggleChipActive : ''}`}
                          onClick={onToggleTanksLayer}
                          disabled={mapDisplayMode === 'zoning_only'}
                        >
                          <span>Tanques / Plantas</span>
                          <span className={gisStyles.chipCount}>
                            {tanksCount}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${showDmaCoverageLayer ? gisStyles.toggleChipActive : ''}`}
                          onClick={onToggleDmaCoverageLayer}
                        >
                          <span>Polígonos Tanques</span>
                          <span className={gisStyles.chipCount}>
                            {dmaCoverageCount}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${gisStyles.toggleChipDanger} ${showAffectedZonesLayer ? gisStyles.toggleChipDangerActive : ''}`}
                          onClick={onToggleAffectedZonesLayer}
                          title="Activar o desactivar los polígonos rojos y etiquetas de zonas cortadas por válvulas cerradas"
                        >
                          <span>Zonas Cortadas</span>
                          <span className={gisStyles.chipCount}>
                            {affectedZonesCount}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className={panelStyles.sectionDivider} />

                    <div
                      className={`${gisStyles.simulationBox} ${closedValvesCount > 0 ? gisStyles.simulationBoxActive : ''}`}
                    >
                      <span className={gisStyles.sectionLabel}>
                        Control de Zonas Cortadas
                      </span>
                      <div className={gisStyles.togglesGrid}>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${gisStyles.toggleChipDanger} ${onlyAffectedZones ? gisStyles.toggleChipDangerActive : ''}`}
                          onClick={onToggleOnlyAffectedZones}
                          disabled={affectedZonesCount === 0}
                          title="Mostrar únicamente los polígonos rojos de zonas cortadas en el mapa"
                        >
                          <span>Solo Cortadas</span>
                          <span className={gisStyles.chipCount}>
                            {affectedZonesCount}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={`${gisStyles.toggleChip} ${gisStyles.toggleChipDanger} ${showAffectedConnectionsOnMap ? gisStyles.toggleChipDangerActive : ''}`}
                          onClick={onToggleAffectedConnectionsLayer}
                          disabled={affectedConnectionsCount === 0}
                          title="Mostrar u ocultar puntos de acometidas domiciliarias afectadas"
                        >
                          <span>Acomet. Cortadas</span>
                          <span className={gisStyles.chipCount}>
                            {affectedConnectionsCount}
                          </span>
                        </button>
                      </div>

                      {closedValvesCount > 0 ? (
                        <div className={gisStyles.cutActionRow}>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            color="red"
                            leftIcon={<Home size={13} />}
                            disabled={affectedConnectionsCount === 0}
                            onClick={onOpenAffectedConnectionsModal}
                          >
                            Ver Acometidas ({affectedConnectionsCount})
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            color="teal"
                            leftIcon={<Unlock size={13} />}
                            onClick={onOpenAllValves}
                          >
                            Restaurar Red ({closedValvesCount})
                          </Button>
                        </div>
                      ) : (
                        <span className={gisStyles.simulationHint}>
                          Selecciona una zona o válvula en el mapa de la derecha
                          para habilitar o deshabilitar el cierre desde su
                          etiqueta.
                        </span>
                      )}
                    </div>

                    <div className={panelStyles.sectionDivider} />

                    <div className={gisStyles.section}>
                      <span className={gisStyles.sectionLabel}>Filtros</span>
                      <div className={gisStyles.filterRow}>
                        <Select
                          value={selectedSector ?? ''}
                          onChange={(e) =>
                            onSelectSector(e.target.value || null)
                          }
                          size='small'
                          aria-label="Filtrar capas GIS por sector"
                        >
                          <option value="">
                            Todos los sectores ({availableSectors.length})
                          </option>
                          {availableSectors.map((sector) => (
                            <option key={sector} value={sector}>
                              {sector}
                            </option>
                          ))}
                        </Select>

                        <Select
                          value={
                            selectedDiameterMm !== null
                              ? String(selectedDiameterMm)
                              : ''
                          }
                          size='small'
                          onChange={(e) => {
                            const raw = e.target.value;
                            onSelectDiameterMm(
                              raw ? Number.parseInt(raw, 10) : null
                            );
                          }}
                          aria-label="Filtrar válvulas reguladoras por diámetro"
                        >
                          <option value="">Todos los diámetros</option>
                          {availableDiametersMm.map((diameter) => (
                            <option key={diameter} value={String(diameter)}>
                              Reguladora Ø {diameter} mm
                            </option>
                          ))}
                        </Select>
                      </div>
                    </div>

                    <div className={panelStyles.sectionDivider} />

                    <div className={gisStyles.section}>
                      <span className={gisStyles.sectionLabel}>
                        Buscar válvula por código
                      </span>
                      <form
                        className={gisStyles.searchForm}
                        onSubmit={handleSearchSubmit}
                      >
                        <Input
                          type="text"
                          size="small"
                          placeholder="Ej. VREG-40MM-01 o VCTRL-020"
                          value={valveSearchText}
                          onChange={(e) => setValveSearchText(e.target.value)}
                        />
                        <Tooltip
                          content="Buscar válvula"
                          followCursor={false}
                        >
                          <Button
                            type="submit"
                            size="xs"
                            variant="outline"
                            circle
                            leftIcon={<Search size={13} />}
                            disabled={loading || !valveSearchText.trim()}
                            title="Buscar válvula"
                          />
                        </Tooltip>
                      </form>
                    </div>

                    {sectorSummaries.length > 0 && (
                      <>
                        <div className={panelStyles.sectionDivider} />
                        <SectorSummaryList
                          sectorSummaries={sectorSummaries}
                          selectedSector={selectedSector}
                          onSelectSector={onSelectSector}
                          variant="detailed"
                        />
                      </>
                    )}
                  </>
                )}
              </>
            }
            secondaryTitle="Resultado de Filtración en Mapa"
            secondaryIcon={<MapIcon size={14} />}
            secondaryBadge={`${activeModeLabel} · ${totalVisibleOnMap} elem.`}
            secondaryContent={
              <>
                <div className={gisStyles.previewSummaryBar}>
                  <span
                    className={`${gisStyles.previewStatChip} ${gisStyles.previewStatChipAccent}`}
                  >
                    Vista: {activeModeLabel}
                  </span>
                  {selectedSector && (
                    <span
                      className={`${gisStyles.previewStatChip} ${gisStyles.previewStatChipAccent}`}
                    >
                      Sector: {selectedSector}
                    </span>
                  )}
                  {selectedDiameterMm !== null && (
                    <span
                      className={`${gisStyles.previewStatChip} ${gisStyles.previewStatChipAccent}`}
                    >
                      Diámetro: Ø {selectedDiameterMm} mm
                    </span>
                  )}
                  {selectedElementLabel && (
                    <span
                      className={`${gisStyles.previewStatChip} ${gisStyles.previewStatChipSelected}`}
                    >
                      Enfocado: {selectedElementLabel}
                    </span>
                  )}
                  <span className={gisStyles.previewStatChip}>
                    Zonas: {visibleZoningCount}
                  </span>
                  <span className={gisStyles.previewStatChip}>
                    Reguladoras: {visibleRegulatingCount}
                  </span>
                  <span className={gisStyles.previewStatChip}>
                    Control: {visibleControlCount}
                  </span>
                  <span className={gisStyles.previewStatChip}>
                    Tanques: {visibleTanksCount}
                  </span>
                  {visibleDmaCount > 0 && (
                    <span className={gisStyles.previewStatChip}>
                      Polígonos Tanques: {visibleDmaCount}
                    </span>
                  )}
                  {affectedZonesCount > 0 && (
                    <span
                      className={`${gisStyles.previewStatChip} ${showAffectedZonesLayer ? gisStyles.previewStatChipDanger : gisStyles.previewStatChipWarn}`}
                    >
                      <ShieldAlert size={12} />
                      {showAffectedZonesLayer
                        ? `Zonas cortadas: ${affectedZonesCount} (${affectedAreaHectares} ha)`
                        : `Zonas cortadas ocultas (${affectedZonesCount})`}
                    </span>
                  )}
                  {onlyAffectedZones && affectedZonesCount > 0 && (
                    <span
                      className={`${gisStyles.previewStatChip} ${gisStyles.previewStatChipDanger}`}
                    >
                      Filtro: Solo cortadas
                    </span>
                  )}
                  {affectedConnectionsCount > 0 && (
                    <span
                      className={`${gisStyles.previewStatChip} ${showAffectedConnectionsOnMap ? gisStyles.previewStatChipDanger : ''}`}
                    >
                      Acometidas cortadas:{' '}
                      {showAffectedConnectionsOnMap
                        ? affectedConnectionsCount
                        : 'ocultas'}
                    </span>
                  )}
                  {totalVisibleOnMap === 0 && (
                    <span
                      className={`${gisStyles.previewStatChip} ${gisStyles.previewStatChipWarn}`}
                    >
                      Sin resultados visibles
                    </span>
                  )}
                </div>

                <div className={gisStyles.previewMapViewport}>
                  {loading && (
                    <div className={gisStyles.previewLoadingPill}>
                      Actualizando resultado en mapa...
                    </div>
                  )}
                  {modalMapPreview}
                  {!loading && totalVisibleOnMap === 0 && (
                    <div className={gisStyles.previewEmptyOverlay}>
                      No hay elementos visibles con los filtros actuales
                    </div>
                  )}
                </div>
              </>
            }
          />
        ) : (
          <>
            <div className={gisStyles.section}>
              <span className={gisStyles.sectionLabel}>Vista del mapa</span>
              <div
                className={gisStyles.modeSegmented}
                role="group"
                aria-label="Modo de visualización de capas del mapa"
              >
                {DISPLAY_MODE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    title={option.title}
                    className={`${gisStyles.modeBtn} ${mapDisplayMode === option.value ? gisStyles.modeBtnActive : ''}`}
                    onClick={() => onChangeMapDisplayMode(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {!showGisControls && (
              <>
                <div className={panelStyles.sectionDivider} />
                <div className={gisStyles.section}>
                  <span className={gisStyles.sectionLabel}>Capas de Tanques</span>
                  <div className={gisStyles.togglesGrid}>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${showTanksLayer ? gisStyles.toggleChipActive : ''}`}
                      onClick={onToggleTanksLayer}
                      title="Mostrar u ocultar Plantas, Tanques y Bombas"
                    >
                      <span>Tanques / Plantas</span>
                      <span className={gisStyles.chipCount}>{tanksCount}</span>
                    </button>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${showDmaCoverageLayer ? gisStyles.toggleChipActive : ''}`}
                      onClick={onToggleDmaCoverageLayer}
                      title="Mostrar polígonos de cobertura de tanques con colores diferenciados"
                    >
                      <span>Polígonos Tanques</span>
                      <span className={gisStyles.chipCount}>{dmaCoverageCount}</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {showGisControls && (
              <>
                <div className={panelStyles.sectionDivider} />

                <div className={gisStyles.section}>
                  <span className={gisStyles.sectionLabel}>Capas visibles</span>
                  <div className={gisStyles.togglesGrid}>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${visibility.zoning ? gisStyles.toggleChipActive : ''}`}
                      onClick={() => onToggleLayer('zoning')}
                    >
                      <span>Zonificación</span>
                      <span className={gisStyles.chipCount}>{counts.zoning}</span>
                    </button>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${visibility.regulatingValves ? gisStyles.toggleChipActive : ''}`}
                      onClick={() => onToggleLayer('regulatingValves')}
                    >
                      <span>Reguladoras</span>
                      <span className={gisStyles.chipCount}>
                        {counts.regulatingValves}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${visibility.controlValves ? gisStyles.toggleChipActive : ''}`}
                      onClick={() => onToggleLayer('controlValves')}
                    >
                      <span>Control</span>
                      <span className={gisStyles.chipCount}>
                        {counts.controlValves}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${showTanksLayer ? gisStyles.toggleChipActive : ''}`}
                      onClick={onToggleTanksLayer}
                      disabled={mapDisplayMode === 'zoning_only'}
                      title="Mostrar u ocultar Plantas, Tanques y Bombas"
                    >
                      <span>Tanques / Plantas</span>
                      <span className={gisStyles.chipCount}>{tanksCount}</span>
                    </button>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${showDmaCoverageLayer ? gisStyles.toggleChipActive : ''}`}
                      onClick={onToggleDmaCoverageLayer}
                      title="Mostrar polígonos de cobertura de tanques con colores diferenciados (Fucsia / Lima)"
                    >
                      <span>Polígonos Tanques</span>
                      <span className={gisStyles.chipCount}>{dmaCoverageCount}</span>
                    </button>
                    <button
                      type="button"
                      className={`${gisStyles.toggleChip} ${gisStyles.toggleChipDanger} ${showAffectedZonesLayer ? gisStyles.toggleChipDangerActive : ''}`}
                      onClick={onToggleAffectedZonesLayer}
                      title="Activar o desactivar los polígonos rojos de zonas cortadas"
                    >
                      <span>Zonas Cortadas</span>
                      <span className={gisStyles.chipCount}>
                        {affectedZonesCount}
                      </span>
                    </button>
                  </div>
                </div>

                <div className={panelStyles.sectionDivider} />

                <div className={gisStyles.section}>
                  <span className={gisStyles.sectionLabel}>Filtros</span>
                  <div
                    className={`${gisStyles.filterRow} ${isModalMode ? gisStyles.filterRowModal : ''}`}
                  >
                    <Select
                      value={selectedSector ?? ''}
                      onChange={(e) => onSelectSector(e.target.value || null)}
                      aria-label="Filtrar capas GIS por sector"
                    >
                      <option value="">
                        Todos los sectores ({availableSectors.length})
                      </option>
                      {availableSectors.map((sector) => (
                        <option key={sector} value={sector}>
                          {sector}
                        </option>
                      ))}
                    </Select>

                    <Select
                      value={
                        selectedDiameterMm !== null ? String(selectedDiameterMm) : ''
                      }
                      onChange={(e) => {
                        const raw = e.target.value;
                        onSelectDiameterMm(raw ? Number.parseInt(raw, 10) : null);
                      }}
                      aria-label="Filtrar válvulas reguladoras por diámetro"
                    >
                      <option value="">Todos los diámetros</option>
                      {availableDiametersMm.map((diameter) => (
                        <option key={diameter} value={String(diameter)}>
                          Reguladora Ø {diameter} mm
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className={panelStyles.sectionDivider} />

                <div className={gisStyles.section}>
                  <span className={gisStyles.sectionLabel}>
                    Buscar válvula por código
                  </span>
                  <form
                    className={gisStyles.searchForm}
                    onSubmit={handleSearchSubmit}
                  >
                    <Input
                      type="text"
                      size='small'
                      placeholder="Ej. VREG-40MM-01 o VCTRL-020"
                      value={valveSearchText}
                      onChange={(e) => setValveSearchText(e.target.value)}
                    />
                    <Tooltip
                      content="Buscar válvula"
                      followCursor={false}
                    >
                      <Button
                        type="submit"
                        size="xs"
                        variant="outline"
                        circle
                        leftIcon={<Search size={13} />}
                        disabled={loading || !valveSearchText.trim()}
                        title="Buscar válvula"
                      />
                    </Tooltip>
                  </form>
                </div>

                {sectorSummaries.length > 0 && (
                  <>
                    <div className={panelStyles.sectionDivider} />
                    <SectorSummaryList
                      sectorSummaries={sectorSummaries}
                      selectedSector={selectedSector}
                      onSelectSector={onSelectSector}
                      variant="compact"
                    />
                  </>
                )}
              </>
            )}
          </>
        )}
      </HydraulicGisPanelShell>
    );
  };
