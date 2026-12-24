import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Maximize2, Minimize2, RefreshCw } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { MapFullscreenButton } from '@/shared/presentation/components/MapOverlay/MapFullscreenButton';
import { useFullscreenContainer } from '@/shared/presentation/hooks/useFullscreenContainer';
import { useTheme } from '@/shared/presentation/context/ThemeContext';
import type { GeoJsonFeature } from '../../../domain/models/GeoJsonFeature';
import type {
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature
} from '../../../domain/models/HydraulicGis';
import type { MapDisplayMode } from '../../../domain/models/HydraulicSimulation';
import { HydraulicGisLegendCatalog } from '../../../domain/services/HydraulicGisLegendCatalog';
import { HydraulicGisVisualPolicy } from '../../../domain/services/HydraulicGisVisualPolicy';
import { NodeClassifier } from '../../../domain/services/NodeClassifier';
import { useNetworkMapViewModel } from '../../hooks/useNetworkMapViewModel';
import { useHydraulicGisMapViewModel } from '../../hooks/useHydraulicGisMapViewModel';
import { useHydraulicGisSelectionViewModel } from '../../hooks/useHydraulicGisSelectionViewModel';
import { useHydraulicSimulationViewModel } from '../../hooks/useHydraulicSimulationViewModel';
import { useHydraulicGisModalState } from '../../hooks/useHydraulicGisModalState';
import { useAffectedConnectionsViewModel } from '../../hooks/useAffectedConnectionsViewModel';
import { useScadaConnectionDetails } from '../../hooks/useScadaConnectionDetails';
import { HydraulicGisMap } from '../../components/Map/HydraulicGisMap';
import { HydraulicGisControlPanel } from '../../components/Panels/HydraulicGisControlPanel';
import { ValveSimulationPanel } from '../../components/Panels/ValveSimulationPanel';
import { HydraulicGisDetailPanel } from '../../components/Panels/HydraulicGisDetailPanel';
import { ScadaLegendPanel } from '../../components/Panels/ScadaLegendPanel';
import { ValveAffectedConnectionsModal } from '../../components/Modal/ValveAffectedConnectionsModal';
import styles from './HydraulicGisPage.module.css';

export const HydraulicGisPage: React.FC = () => {
  const { theme } = useTheme();
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const {
    containerRef,
    isFullscreen,
    isSupported: isFullscreenSupported,
    toggleFullscreen
  } = useFullscreenContainer<HTMLDivElement>();

  // Infraestructura puntual (solo Plantas, Tanques, Bombas, Captaciones) + cobertura DMA opcional
  const { geoJsonData, loading: loadingFacilities, fetchMapData } =
    useNetworkMapViewModel();

  // Capas GIS hidráulicas (Zonificación + Válvulas Reguladoras + Válvulas de Control)
  const {
    hydraulicMapData,
    sectorSummaries,
    visibility,
    selectedSector,
    selectedDiameterMm,
    loadingHydraulic,
    errorHydraulic,
    availableSectors,
    availableDiametersMm,
    toggleLayer,
    setSelectedSector,
    setSelectedDiameterMm,
    resetFilters,
    fetchHydraulicData
  } = useHydraulicGisMapViewModel();

  // Detalle de selección y búsqueda de válvulas cercanas
  const {
    selectedFeature,
    zoneDetail,
    valveDetail,
    nearbyValves,
    loadingDetail,
    loadingNearby,
    errorDetail,
    selectFeature,
    searchValveByCode,
    findNearbyValves,
    clearSelection: clearHydraulicSelection
  } = useHydraulicGisSelectionViewModel();

  // Simulación de apertura/cierre de válvulas y modo de visualización
  const {
    mapDisplayMode,
    closedValveCodes,
    simulationImpact,
    setMapDisplayMode,
    toggleValveClosure,
    openValve,
    closeZoneValves,
    openZoneValves,
    openAllValves
  } = useHydraulicSimulationViewModel(hydraulicMapData);

  // Acometidas afectadas en tiempo real por las válvulas cerradas en simulación
  const {
    affectedConnectionsData,
    loadingAffectedConnections,
    showAffectedConnectionsOnMap,
    toggleShowAffectedConnectionsOnMap
  } = useAffectedConnectionsViewModel(closedValveCodes);

  // Estado local limpio de paneles, modales bajo demanda y capas de tanques
  const [showTanksLayer, setShowTanksLayer] = useState<boolean>(true);
  const [showDmaCoverageLayer, setShowDmaCoverageLayer] =
    useState<boolean>(false);
  const [showAffectedZonesLayer, setShowAffectedZonesLayer] =
    useState<boolean>(true);
  const [onlyAffectedZones, setOnlyAffectedZones] = useState<boolean>(false);
  const [selectedTankFeature, setSelectedTankFeature] =
    useState<GeoJsonFeature | null>(null);
  const [selectedAffectedConnection, setSelectedAffectedConnection] =
    useState<AffectedConnectionGeoJsonFeature | null>(null);
  const [isAffectedModalOpen, setIsAffectedModalOpen] =
    useState<boolean>(false);
  const [isControlExpanded, setIsControlExpanded] = useState<boolean>(false);
  const [isSimulationExpanded, setIsSimulationExpanded] =
    useState<boolean>(true);
  const [isDetailExpanded, setIsDetailExpanded] = useState<boolean>(true);
  const [isLegendExpanded, setIsLegendExpanded] = useState<boolean>(false);
  const { activeModal, isModalOpen, openModal, closeModal } =
    useHydraulicGisModalState();

  const { connectionDetails, loadingConnection, errorConnection } =
    useScadaConnectionDetails(
      selectedAffectedConnection?.properties.cadastralKey ?? null
    );

  const legendGroups = useMemo(() => HydraulicGisLegendCatalog.getGroups(), []);

  useEffect(() => {
    void fetchMapData();
  }, [fetchMapData]);

  // Extrae ÚNICAMENTE Plantas, Tanques, Bombas y Captaciones (cero acometidas ni líneas virtuales)
  const facilityNodes = useMemo<readonly GeoJsonFeature[]>(() => {
    if (!geoJsonData?.features) return [];
    return geoJsonData.features.filter(
      (feature) =>
        feature.geometry.type === 'Point' &&
        (NodeClassifier.isPlant(feature) ||
          NodeClassifier.isTank(feature) ||
          NodeClassifier.isPump(feature) ||
          NodeClassifier.isSource(feature))
    );
  }, [geoJsonData]);

  const dmaCoveragePolygons = useMemo<readonly GeoJsonFeature[]>(() => {
    if (!geoJsonData?.features) return [];
    return geoJsonData.features.filter((feature) =>
      NodeClassifier.isHydraulicSector(feature)
    );
  }, [geoJsonData]);

  const isFullMapMode =
    !isControlExpanded &&
    !isSimulationExpanded &&
    !isDetailExpanded &&
    !isLegendExpanded &&
    activeModal === null;

  const handleToggleFullMapMode = useCallback(() => {
    if (isFullMapMode) {
      setIsSimulationExpanded(true);
      setIsDetailExpanded(true);
    } else {
      closeModal();
      setIsControlExpanded(false);
      setIsSimulationExpanded(false);
      setIsDetailExpanded(false);
      setIsLegendExpanded(false);
    }
  }, [closeModal, isFullMapMode]);

  const handleToggleValveClosure = useCallback(
    (code: string) => {
      if (mapDisplayMode === 'network_only') {
        setMapDisplayMode('all');
      }
      if (!visibility.zoning) {
        toggleLayer('zoning');
      }
      setShowAffectedZonesLayer(true);
      toggleValveClosure(code);
    },
    [
      mapDisplayMode,
      setMapDisplayMode,
      visibility.zoning,
      toggleLayer,
      toggleValveClosure
    ]
  );

  const handleCloseZoneValves = useCallback(
    (zoneId: number) => {
      if (mapDisplayMode === 'network_only') {
        setMapDisplayMode('all');
      }
      if (!visibility.zoning) {
        toggleLayer('zoning');
      }
      setShowAffectedZonesLayer(true);
      closeZoneValves(zoneId);
    },
    [
      mapDisplayMode,
      setMapDisplayMode,
      visibility.zoning,
      toggleLayer,
      closeZoneValves
    ]
  );

  const handleChangeMapDisplayMode = useCallback(
    (mode: MapDisplayMode) => {
      setMapDisplayMode(mode);
      if (mode === 'zoning_only') {
        setSelectedTankFeature(null);
      } else if (mode === 'network_only') {
        clearHydraulicSelection();
      }
    },
    [clearHydraulicSelection, setMapDisplayMode]
  );

  const handleSelectHydraulicFeature = useCallback(
    (feature: HydraulicMapFeature) => {
      setSelectedTankFeature(null);
      setSelectedAffectedConnection(null);
      setIsDetailExpanded(true);
      void selectFeature(feature);
    },
    [selectFeature]
  );

  const handleSelectTankFeature = useCallback(
    (feature: GeoJsonFeature) => {
      clearHydraulicSelection();
      setSelectedAffectedConnection(null);
      setSelectedTankFeature(feature);
      setIsDetailExpanded(true);
    },
    [clearHydraulicSelection]
  );

  const handleSelectAffectedConnection = useCallback(
    (connection: AffectedConnectionGeoJsonFeature) => {
      clearHydraulicSelection();
      setSelectedTankFeature(null);
      setSelectedAffectedConnection(connection);
      setIsDetailExpanded(true);
    },
    [clearHydraulicSelection]
  );

  const handleClearAnySelection = useCallback(() => {
    clearHydraulicSelection();
    setSelectedTankFeature(null);
    setSelectedAffectedConnection(null);
  }, [clearHydraulicSelection]);

  const handleOpenAllValves = useCallback(() => {
    openAllValves();
    setOnlyAffectedZones(false);
    setSelectedAffectedConnection(null);
    setIsAffectedModalOpen(false);
  }, [openAllValves]);

  const handleSearchValveCode = useCallback(
    async (code: string) => {
      setSelectedTankFeature(null);
      setIsDetailExpanded(true);
      await searchValveByCode(code);
    },
    [searchValveByCode]
  );

  const handleFindNearbyValves = useCallback(
    (latitude: number, longitude: number) => {
      void findNearbyValves(latitude, longitude, 500);
    },
    [findNearbyValves]
  );

  const handleSelectNearbyValve = useCallback(
    (code: string) => {
      void handleSearchValveCode(code);
    },
    [handleSearchValveCode]
  );

  const handleToggleOnlyAffectedZones = useCallback(() => {
    setOnlyAffectedZones((prev) => {
      const next = !prev;
      if (next) {
        setShowAffectedZonesLayer(true);
      }
      return next;
    });
  }, []);

  const handleResetAll = useCallback(() => {
    resetFilters();
    setShowTanksLayer(true);
    setShowDmaCoverageLayer(false);
    setShowAffectedZonesLayer(true);
    setOnlyAffectedZones(false);
  }, [resetFilters]);

  const handleRefresh = useCallback(() => {
    void fetchHydraulicData();
    void fetchMapData();
  }, [fetchHydraulicData, fetchMapData]);

  const isLoading = loadingHydraulic || loadingFacilities;

  const selectedElementLabel = selectedFeature
    ? selectedFeature.properties.code
    : selectedTankFeature
      ? (selectedTankFeature.properties.name ??
        selectedTankFeature.properties.code ??
        'Instalación')
      : selectedAffectedConnection
        ? selectedAffectedConnection.properties.cadastralKey
        : null;

  const sharedMapProps = {
    hydraulicMapData,
    facilityNodes,
    dmaCoveragePolygons,
    showTanksLayer,
    showDmaCoverageLayer,
    onToggleDmaCoverageLayer: () => setShowDmaCoverageLayer((prev) => !prev),
    mapDisplayMode,
    onChangeMapDisplayMode: handleChangeMapDisplayMode,
    selectedHydraulicFeature: selectedFeature,
    selectedTankFeature,
    selectedSector,
    selectedDiameterMm,
    simulationImpact,
    showAffectedZonesLayer,
    onlyAffectedZones,
    affectedConnectionsData,
    showAffectedConnectionsOnMap,
    selectedAffectedConnection,
    onSelectHydraulicFeature: handleSelectHydraulicFeature,
    onSelectTankFeature: handleSelectTankFeature,
    onSelectAffectedConnection: handleSelectAffectedConnection,
    onOpenAffectedConnectionsModal: () => setIsAffectedModalOpen(true),
    onToggleValveClosure: handleToggleValveClosure,
    onCloseZoneValves: handleCloseZoneValves,
    onOpenZoneValves: openZoneValves,
    onClearSelection: handleClearAnySelection,
    onOpenAllValves: handleOpenAllValves
  };

  return (
    <div ref={containerRef} className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerTitleGroup}>
          <h1>Zonificación, Válvulas y Tanques — Mapa GIS</h1>
        </div>
        <div className={styles.headerActions}>
          <MapFullscreenButton
            isFullscreen={isFullscreen}
            isSupported={isFullscreenSupported}
            onToggle={toggleFullscreen}
            variant="inline"
            showLabel
          />
          <Button
            leftIcon={
              isFullMapMode ? <Minimize2 size={15} /> : <Maximize2 size={15} />
            }
            onClick={handleToggleFullMapMode}
            variant="outline"
            size="xs"
          >
            {isFullMapMode ? 'Mostrar Paneles' : 'Mapa Total'}
          </Button>
          <Button
            leftIcon={
              <RefreshCw
                size={16}
                className={isLoading ? styles.spin : ''}
              />
            }
            onClick={handleRefresh}
            disabled={isLoading}
            variant="dashed"
            size="xs"
          >
            Actualizar
          </Button>
        </div>
      </header>

      <APIProvider apiKey={apiKey} libraries={['marker']}>
        <div className={styles.content}>
          {isLoading && (
            <div className="circular-progress">
              <CircularProgress label="Cargando capas GIS..." />
            </div>
          )}
          {errorHydraulic && <div className={styles.error}>{errorHydraulic}</div>}

          <div className={styles.mapContainer}>
            <HydraulicGisMap
              key={`main-${theme}`}
              mapInstanceId="hydraulic-gis-main"
              hideFloatingFullscreen
              {...sharedMapProps}
            />
          </div>

          <aside className={styles.sidebar}>
            <ValveSimulationPanel
              features={hydraulicMapData?.features ?? []}
              simulationImpact={simulationImpact}
              affectedConnectionsSummary={affectedConnectionsData?.summary ?? null}
              loadingAffectedConnections={loadingAffectedConnections}
              showAffectedConnectionsOnMap={showAffectedConnectionsOnMap}
              onToggleShowAffectedConnectionsOnMap={
                toggleShowAffectedConnectionsOnMap
              }
              onOpenAffectedConnectionsModal={() => {
                if (isModalOpen('simulation')) {
                  closeModal();
                }
                setIsAffectedModalOpen(true);
              }}
              isExpanded={isSimulationExpanded}
              isModalOpen={isModalOpen('simulation')}
              onOpenModal={() => openModal('simulation')}
              onCloseModal={closeModal}
              onTogglePanel={() => setIsSimulationExpanded((prev) => !prev)}
              selectedZoneId={
                selectedFeature &&
                  HydraulicGisVisualPolicy.isZoningFeature(selectedFeature)
                  ? selectedFeature.properties.zoneId
                  : null
              }
              selectedValveCode={
                selectedFeature &&
                  HydraulicGisVisualPolicy.isValveFeature(selectedFeature)
                  ? selectedFeature.properties.code
                  : null
              }
              onToggleValveClosure={handleToggleValveClosure}
              onOpenZoneValves={openZoneValves}
              onOpenAllValves={handleOpenAllValves}
              onFocusFeature={(feature) => {
                setSelectedTankFeature(null);
                setSelectedAffectedConnection(null);
                setIsDetailExpanded(true);
                if (isModalOpen('simulation')) {
                  closeModal();
                }
                void selectFeature(feature);
              }}
            />

            <HydraulicGisControlPanel
              mapDisplayMode={mapDisplayMode}
              onChangeMapDisplayMode={handleChangeMapDisplayMode}
              visibility={visibility}
              showTanksLayer={showTanksLayer}
              showDmaCoverageLayer={showDmaCoverageLayer}
              showAffectedZonesLayer={showAffectedZonesLayer}
              onlyAffectedZones={onlyAffectedZones}
              showAffectedConnectionsOnMap={showAffectedConnectionsOnMap}
              tanksCount={facilityNodes.length}
              dmaCoverageCount={dmaCoveragePolygons.length}
              affectedZonesCount={simulationImpact.affectedZones.length}
              closedValvesCount={simulationImpact.closedValves.length}
              affectedAreaHectares={simulationImpact.totalAffectedAreaHectares}
              affectedConnectionsCount={
                affectedConnectionsData?.summary.totalAffectedConnections ?? 0
              }
              onToggleTanksLayer={() => setShowTanksLayer((prev) => !prev)}
              onToggleDmaCoverageLayer={() =>
                setShowDmaCoverageLayer((prev) => !prev)
              }
              onToggleAffectedZonesLayer={() =>
                setShowAffectedZonesLayer((prev) => !prev)
              }
              onToggleOnlyAffectedZones={handleToggleOnlyAffectedZones}
              onToggleAffectedConnectionsLayer={
                toggleShowAffectedConnectionsOnMap
              }
              onOpenAllValves={handleOpenAllValves}
              onOpenAffectedConnectionsModal={() => {
                if (isModalOpen('controls')) {
                  closeModal();
                }
                setIsAffectedModalOpen(true);
              }}
              counts={
                hydraulicMapData?.metadata.countsByLayer ?? {
                  zoning: 0,
                  regulatingValves: 0,
                  controlValves: 0
                }
              }
              sectorSummaries={sectorSummaries}
              availableSectors={availableSectors}
              availableDiametersMm={availableDiametersMm}
              selectedSector={selectedSector}
              selectedDiameterMm={selectedDiameterMm}
              loading={loadingHydraulic}
              isExpanded={isControlExpanded}
              isModalOpen={isModalOpen('controls')}
              onOpenModal={() => openModal('controls')}
              onCloseModal={closeModal}
              onTogglePanel={() => setIsControlExpanded((prev) => !prev)}
              onToggleLayer={toggleLayer}
              onSelectSector={setSelectedSector}
              onSelectDiameterMm={setSelectedDiameterMm}
              onResetFilters={handleResetAll}
              onSearchValveCode={handleSearchValveCode}
              selectedElementLabel={selectedElementLabel}
              modalMapPreview={
                isModalOpen('controls') ? (
                  <HydraulicGisMap
                    key={`preview-${theme}`}
                    mapInstanceId="hydraulic-gis-controls-preview"
                    isPreviewMode
                    {...sharedMapProps}
                  />
                ) : undefined
              }
            />

            <HydraulicGisDetailPanel
              selectedFeature={selectedFeature}
              selectedTankFeature={selectedTankFeature}
              selectedAffectedConnection={selectedAffectedConnection}
              connectionDetails={connectionDetails}
              loadingConnection={loadingConnection}
              errorConnection={errorConnection}
              zoneDetail={zoneDetail}
              valveDetail={valveDetail}
              nearbyValves={nearbyValves}
              simulationImpact={simulationImpact}
              loadingDetail={loadingDetail}
              loadingNearby={loadingNearby}
              errorDetail={errorDetail}
              isExpanded={isDetailExpanded}
              isModalOpen={isModalOpen('detail')}
              onOpenModal={() => openModal('detail')}
              onCloseModal={closeModal}
              onToggle={() => setIsDetailExpanded((prev) => !prev)}
              onClearSelection={handleClearAnySelection}
              onToggleValveClosure={handleToggleValveClosure}
              onOpenValve={openValve}
              onCloseZoneValves={handleCloseZoneValves}
              onOpenZoneValves={openZoneValves}
              onFindNearby={handleFindNearbyValves}
              onSelectNearbyValve={handleSelectNearbyValve}
            />
          </aside>

          <ScadaLegendPanel
            groups={legendGroups}
            isExpanded={isLegendExpanded}
            onToggle={() => setIsLegendExpanded((prev) => !prev)}
          />
        </div>

        <ValveAffectedConnectionsModal
          isOpen={isAffectedModalOpen}
          onClose={() => setIsAffectedModalOpen(false)}
          connections={affectedConnectionsData?.features ?? []}
          summary={affectedConnectionsData?.summary ?? null}
          loading={loadingAffectedConnections}
          hydraulicMapFeatures={hydraulicMapData?.features ?? []}
          simulationImpact={simulationImpact}
          dmaCoveragePolygons={dmaCoveragePolygons}
          initialSelectedConnection={selectedAffectedConnection}
          onSelectConnection={handleSelectAffectedConnection}
        />
      </APIProvider>
    </div>
  );
};
