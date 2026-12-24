import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { Maximize2, Minimize2, RefreshCw } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { MapFullscreenButton } from '@/shared/presentation/components/MapOverlay/MapFullscreenButton';
import { useFullscreenContainer } from '@/shared/presentation/hooks/useFullscreenContainer';
import { useTheme } from '@/shared/presentation/context/ThemeContext';
import type { GeoJsonFeature } from '../../../domain/models/GeoJsonFeature';
import { NodeClassifier } from '../../../domain/services/NodeClassifier';
import { NetworkVisibilityPolicy } from '../../../domain/services/NetworkVisibilityPolicy';
import { ScadaLegendCatalog } from '../../../domain/services/ScadaLegendCatalog';
import { TankAnalyticsTargetResolver } from '../../../domain/services/TankAnalyticsTargetResolver';
import { useNetworkMapViewModel } from '../../hooks/useNetworkMapViewModel';
import { useScadaTelemetryViewModel } from '../../hooks/useScadaTelemetryViewModel';
import { useScadaConnectionDetails } from '../../hooks/useScadaConnectionDetails';
import { useMapOverlayPanelsViewModel } from '../../hooks/useMapOverlayPanelsViewModel';
import { ScadaMap } from '../../components/Map/ScadaMap';
import { TankConnectionsModal } from '../../components/Modal/TankConnectionsModal';
import { TankMonthlySummaryModal } from '../../components/Modal/TankMonthlySummaryModal';
import { TankConnectionsDetailModal } from '../../components/Modal/TankConnectionsDetailModal';
import { ScadaLegendPanel } from '../../components/Panels/ScadaLegendPanel';
import { ScadaTelemetryPanel } from '../../components/Panels/ScadaTelemetryPanel';
import { ScadaNodeDetailPanel } from '../../components/Panels/ScadaNodeDetailPanel';
import styles from './ScadaDashboardPage.module.css';

export const ScadaDashboardPage: React.FC = () => {
  const { geoJsonData, loading, error, fetchMapData } =
    useNetworkMapViewModel();
  const { scadaData, loadingScada, errorScada, fetchScadaData } =
    useScadaTelemetryViewModel();
  const {
    panelsState,
    isFullMapMode,
    togglePanel,
    setPanelExpanded,
    toggleFullMapMode
  } = useMapOverlayPanelsViewModel();

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const [selectedNode, setSelectedNode] = useState<GeoJsonFeature | null>(null);
  const [selectedTankFilter, setSelectedTankFilter] = useState<string | null>(
    null
  );
  const [isConnectionsModalOpen, setIsConnectionsModalOpen] = useState(false);
  const [isMonthlySummaryModalOpen, setIsMonthlySummaryModalOpen] =
    useState(false);
  const [isConnectionsDetailModalOpen, setIsConnectionsDetailModalOpen] =
    useState(false);
  const { theme } = useTheme();
  const {
    containerRef,
    isFullscreen,
    isSupported: isFullscreenSupported,
    toggleFullscreen
  } = useFullscreenContainer<HTMLDivElement>();

  const legendGroups = useMemo(() => ScadaLegendCatalog.getGroups(), []);

  const handleNodeSelect = useCallback(
    (node: GeoJsonFeature | null) => {
      setSelectedNode(node);
      if (!node) return;

      setPanelExpanded('nodeDetail', true);

      // Si el usuario hace clic directamente en un tanque o planta en el mapa,
      // activamos su filtro para mostrar únicamente sus acometidas.
      if (
        (NodeClassifier.isTank(node) || NodeClassifier.isPlant(node)) &&
        node.properties?.name
      ) {
        setSelectedTankFilter(node.properties.name);
      }
    },
    [setPanelExpanded]
  );

  // Activación automática de "Detalle del Nodo" al seleccionar un filtro de tanque o planta
  const handleTankFilterChange = useCallback(
    (tankName: string | null) => {
      setSelectedTankFilter(tankName);

      if (tankName && geoJsonData?.features) {
        const facilityFeature = geoJsonData.features.find(
          (f) =>
            (NodeClassifier.isTank(f) || NodeClassifier.isPlant(f)) &&
            f.properties?.name === tankName
        );
        if (facilityFeature) {
          setSelectedNode(facilityFeature);
          setPanelExpanded('nodeDetail', true);
        }
      } else if (!tankName) {
        setIsConnectionsModalOpen(false);
        setSelectedNode((prev) =>
          prev &&
          (NodeClassifier.isTank(prev) ||
            NodeClassifier.isPlant(prev) ||
            NodeClassifier.isConnection(prev))
            ? null
            : prev
        );
      }
    },
    [geoJsonData, setPanelExpanded]
  );

  // Nombre del tanque/planta actualmente activo (por filtro o por nodo seleccionado)
  const activeTankName = useMemo(() => {
    if (
      selectedNode &&
      (NodeClassifier.isTank(selectedNode) ||
        NodeClassifier.isPlant(selectedNode))
    ) {
      return selectedNode.properties?.name || null;
    }
    return selectedTankFilter || null;
  }, [selectedNode, selectedTankFilter]);

  // Acometidas estrictamente abastecidas por el tanque/planta activo (nunca todas a la vez)
  const tankConnections = useMemo(
    () =>
      NetworkVisibilityPolicy.getConnectionsByTank(
        geoJsonData?.features,
        activeTankName
      ),
    [geoJsonData, activeTankName]
  );

  const handleOpenConnectionsModal = useCallback(() => {
    if (
      NetworkVisibilityPolicy.canDisplayConnections(activeTankName) &&
      tankConnections.length > 0
    ) {
      setIsConnectionsModalOpen(true);
    }
  }, [activeTankName, tankConnections.length]);

  const analyticsTarget = useMemo(
    () =>
      TankAnalyticsTargetResolver.resolve(selectedNode, geoJsonData?.features),
    [selectedNode, geoJsonData]
  );

  const handleOpenMonthlySummaryModal = useCallback(() => {
    if (analyticsTarget) {
      setIsMonthlySummaryModalOpen(true);
    }
  }, [analyticsTarget]);

  const handleOpenConnectionsDetailModal = useCallback(() => {
    if (analyticsTarget) {
      setIsConnectionsDetailModalOpen(true);
    }
  }, [analyticsTarget]);

  const { connectionDetails, loadingConnection, errorConnection } =
    useScadaConnectionDetails(
      selectedNode?.properties?.nodeType === 'CONNECTION'
        ? selectedNode?.properties?.cadastralKey
        : null
    );

  useEffect(() => {
    fetchMapData();
    fetchScadaData();
  }, [fetchMapData, fetchScadaData]);

  const handleRefresh = useCallback(() => {
    fetchMapData();
    fetchScadaData();
  }, [fetchMapData, fetchScadaData]);

  const handleToggleFilter = useCallback(
    () => togglePanel('filter'),
    [togglePanel]
  );
  const handleToggleTelemetry = useCallback(
    () => togglePanel('telemetry'),
    [togglePanel]
  );
  const handleToggleNodeDetail = useCallback(
    () => togglePanel('nodeDetail'),
    [togglePanel]
  );
  const handleToggleLegend = useCallback(
    () => togglePanel('legend'),
    [togglePanel]
  );

  return (
    <div ref={containerRef} className={styles.container}>
      <header className={styles.header}>
        <h1>Red de Distribución de Agua de Plantas y Tanques</h1>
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
            onClick={toggleFullMapMode}
            variant="outline"
            size="xs"
            title={
              isFullMapMode
                ? 'Restaurar leyendas y paneles sobre el mapa'
                : 'Minimizar todas las leyendas y paneles para ver el mapa total'
            }
          >
            {isFullMapMode ? 'Mostrar Paneles' : 'Mapa Total'}
          </Button>
          <Button
            leftIcon={
              <RefreshCw
                size={18}
                className={loading || loadingScada ? styles.spin : ''}
              />
            }
            onClick={handleRefresh}
            disabled={loading || loadingScada}
            variant="dashed"
            size="xs"
          >
            Actualizar
          </Button>
        </div>
      </header>

      <div className={styles.content}>
        {(loading || loadingScada) && (
          <div className="circular-progress">
            <CircularProgress label="Loading..." />
          </div>
        )}
        {(error || errorScada) && (
          <div className={styles.error}>{error || errorScada}</div>
        )}

        <div className={styles.mapContainer}>
          <APIProvider apiKey={apiKey} libraries={['marker']}>
            <ScadaMap
              key={theme}
              geoJsonData={geoJsonData}
              onNodeSelect={handleNodeSelect}
              selectedNode={selectedNode}
              selectedTankFilter={selectedTankFilter}
              onTankFilterChange={handleTankFilterChange}
              isFilterExpanded={panelsState.filter}
              onToggleFilterExpand={handleToggleFilter}
              hideFloatingFullscreen
            />
          </APIProvider>
        </div>

        <aside className={styles.sidebar}>
          <ScadaTelemetryPanel
            activeTankName={activeTankName}
            connectionsCount={tankConnections.length}
            isExpanded={panelsState.telemetry}
            onToggle={handleToggleTelemetry}
            onOpenConnectionsModal={handleOpenConnectionsModal}
          />

          <ScadaNodeDetailPanel
            selectedNode={selectedNode}
            relatedConnectionsCount={tankConnections.length}
            scadaData={scadaData}
            connectionDetails={connectionDetails}
            loadingConnection={loadingConnection}
            errorConnection={errorConnection}
            isExpanded={panelsState.nodeDetail}
            onToggle={handleToggleNodeDetail}
            onClearSelection={() => setSelectedNode(null)}
            onOpenConnectionsModal={handleOpenConnectionsModal}
            analyticsTankCode={analyticsTarget?.tankCode ?? null}
            onOpenMonthlySummaryModal={handleOpenMonthlySummaryModal}
            onOpenConnectionsDetailModal={handleOpenConnectionsDetailModal}
          />
        </aside>

        <ScadaLegendPanel
          groups={legendGroups}
          isExpanded={panelsState.legend}
          onToggle={handleToggleLegend}
        />
      </div>

      <TankConnectionsModal
        isOpen={isConnectionsModalOpen}
        onClose={() => setIsConnectionsModalOpen(false)}
        tankName={activeTankName}
        connections={tankConnections}
        onSelectConnection={handleNodeSelect}
      />

      <TankMonthlySummaryModal
        isOpen={isMonthlySummaryModalOpen}
        onClose={() => setIsMonthlySummaryModalOpen(false)}
        tankCode={analyticsTarget?.tankCode ?? null}
        tankName={analyticsTarget?.displayName ?? null}
      />

      <TankConnectionsDetailModal
        isOpen={isConnectionsDetailModalOpen}
        onClose={() => setIsConnectionsDetailModalOpen(false)}
        tankCode={analyticsTarget?.tankCode ?? null}
        tankName={analyticsTarget?.displayName ?? null}
        mapConnections={tankConnections}
        onSelectConnectionOnMap={handleNodeSelect}
      />
    </div>
  );
};
