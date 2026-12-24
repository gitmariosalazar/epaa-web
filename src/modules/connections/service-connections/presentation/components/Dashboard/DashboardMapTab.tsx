import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Clock,
  Gauge,
  MapPin,
  Navigation,
  Search
} from 'lucide-react';
import {
  APIProvider,
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  ControlPosition,
  InfoWindow,
  Map,
  useMap
} from '@vis.gl/react-google-maps';
import { useTheme } from '@/shared/presentation/context/ThemeContext';
import { FALLBACK_CENTER_ANTONIO_ANTE } from '@/shared/utils/types/IGeolocationData';
import type {
  DashboardFacadeFilter,
  LiveMapConnectionResponse
} from '../../../domain/models/DashboardStats';
import { DASHBOARD_CONNECTION_MAP_PANEL_IDS } from '../../../domain/models/ConnectionMapOverlay';
import { DashboardAdvancementMapLegendCatalog } from '../../../domain/services/DashboardAdvancementMapLegendCatalog';
import { useConnectionMapOverlayViewModel } from '../../hooks/useConnectionMapOverlayViewModel';
import { ConnectionMapLegendPanel } from '../Map/overlays/ConnectionMapLegendPanel';
import { MapFullscreenButton } from '@/shared/presentation/components/MapOverlay/MapFullscreenButton';
import { useFullscreenContainer } from '@/shared/presentation/hooks/useFullscreenContainer';
import styles from '../../pages/ConnectionsDashboardPage/ConnectionsDashboardPage.module.css';
import { Input } from '@/shared/presentation/components/Input/Input';

interface DashboardMapTabProps {
  liveData: LiveMapConnectionResponse[];
  isLoading: boolean;
}

interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

const MapController: React.FC<{
  selectedPin: LiveMapConnectionResponse | null;
}> = ({ selectedPin }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedPin) return;
    map.panTo({
      lat: Number(selectedPin.latitude),
      lng: Number(selectedPin.longitude)
    });
    if ((map.getZoom() ?? 0) < 16) {
      map.setZoom(16);
    }
  }, [map, selectedPin]);

  return null;
};

export const DashboardMapTab: React.FC<DashboardMapTabProps> = ({
  liveData,
  isLoading
}) => {
  const { theme } = useTheme();
  const { overlayState, togglePanel } = useConnectionMapOverlayViewModel(
    DASHBOARD_CONNECTION_MAP_PANEL_IDS
  );
  const {
    containerRef: mapSectionRef,
    isFullscreen,
    isSupported: isFullscreenSupported,
    toggleFullscreen
  } = useFullscreenContainer<HTMLElement>();
  const handleToggleDashboardLegend = useCallback(
    () => togglePanel('dashboardLegend'),
    [togglePanel]
  );
  const [selectedPin, setSelectedPin] =
    useState<LiveMapConnectionResponse | null>(null);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [facadeFilter, setFacadeFilter] =
    useState<DashboardFacadeFilter>('all');
  const [onlyMeterUpdated, setOnlyMeterUpdated] = useState(false);
  const [visibleBounds, setVisibleBounds] = useState<MapBounds | null>(null);
  const lastBoundsUpdateRef = useRef(0);

  const filteredLiveData = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return liveData.filter((conn) => {
      if (facadeFilter === 'yes' && !conn.hasFacade) return false;
      if (facadeFilter === 'no' && conn.hasFacade) return false;
      if (onlyMeterUpdated && !conn.meterUpdated) return false;

      if (!q) return true;
      return (
        (conn.clientName || '').toLowerCase().includes(q) ||
        (conn.cadastralKey || '').toLowerCase().includes(q) ||
        (conn.sector?.toString() || '').toLowerCase().includes(q) ||
        (conn.address || '').toLowerCase().includes(q)
      );
    });
  }, [liveData, searchQuery, facadeFilter, onlyMeterUpdated]);

  const visibleMapConnections = useMemo(() => {
    if (!visibleBounds || filteredLiveData.length <= 50) {
      return filteredLiveData.slice(0, 50);
    }
    const BOUNDS_PADDING_DEG = 0.01;
    return filteredLiveData
      .filter((conn) => {
        const lat = Number(conn.latitude);
        const lng = Number(conn.longitude);
        return (
          lat <= visibleBounds.north + BOUNDS_PADDING_DEG &&
          lat >= visibleBounds.south - BOUNDS_PADDING_DEG &&
          lng <= visibleBounds.east + BOUNDS_PADDING_DEG &&
          lng >= visibleBounds.west - BOUNDS_PADDING_DEG
        );
      })
      .slice(0, 50);
  }, [filteredLiveData, visibleBounds]);

  const legendCounts = useMemo(
    () => DashboardAdvancementMapLegendCatalog.computeCounts(liveData),
    [liveData]
  );

  const legendGroups = useMemo(
    () => DashboardAdvancementMapLegendCatalog.getGroups(legendCounts),
    [legendCounts]
  );

  const facadeStats = useMemo(
    () => ({
      withFacade: legendCounts.withFacade,
      withoutFacade: legendCounts.withoutFacade
    }),
    [legendCounts.withFacade, legendCounts.withoutFacade]
  );

  return (
    <div className={styles.mapTabContent}>
      <section ref={mapSectionRef} className={styles.mapSection}>
        <div className={styles.sectionHeaderRow}>
          <div>
            <h3 className={styles.chartTitle} style={{ margin: 0 }}>
              Mapa de Avance Catastral
            </h3>
            <p className={styles.sectionSubtitle}>
              Visualización geoespacial en vivo con filtros de fachada y
              medidores actualizados.
            </p>
          </div>
          <div className={styles.dimensionPills}>
            <span className={styles.kpiMetaTag}>
              <Clock size={14} /> Georreferenciadas:{' '}
              {liveData.length.toLocaleString()}
            </span>
            <span className={`${styles.badge} ${styles.info}`}>
              <Camera size={12} style={{ marginRight: 4 }} />
              Con fachada: {facadeStats.withFacade.toLocaleString()}
            </span>
            <span className={`${styles.badge} ${styles.warning}`}>
              Sin fachada: {facadeStats.withoutFacade.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Control Bar: Field Filters + Search (Legend now floats inside the map) */}
        <div className={styles.mapControlsRow} style={{ marginTop: '10px' }}>
          <div className={styles.presetGroup}>
            <button
              type="button"
              className={`${styles.presetButton} ${facadeFilter === 'all' ? styles.presetActive : ''}`}
              onClick={() => setFacadeFilter('all')}
            >
              Todas
            </button>
            <button
              type="button"
              className={`${styles.presetButton} ${facadeFilter === 'yes' ? styles.presetActive : ''}`}
              onClick={() => setFacadeFilter('yes')}
            >
              Con fachada
            </button>
            <button
              type="button"
              className={`${styles.presetButton} ${facadeFilter === 'no' ? styles.presetActive : ''}`}
              onClick={() => setFacadeFilter('no')}
            >
              Sin fachada
            </button>
            <button
              type="button"
              className={`${styles.presetButton} ${onlyMeterUpdated ? styles.presetActive : ''}`}
              onClick={() => setOnlyMeterUpdated((prev) => !prev)}
            >
              Medidor Act.
            </button>
          </div>

          <div className={styles.mapSearchWrapper}>
            <Input
              type="text"
              placeholder="Buscar por cliente, sector o clave..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search size={16} />}
              size='small'
            />
            {searchQuery && (
              <button
                type="button"
                className={styles.mapSearchClearButton}
                onClick={() => {
                  setSearchQuery('');
                  setSelectedPin(null);
                }}
                title="Limpiar búsqueda"
              >
                &times;
              </button>
            )}
          </div>
        </div>

        {/* Google Map & Side Panel Body */}
        <div className={styles.mapSectionBody}>
          {(searchQuery.trim() !== '' ||
            facadeFilter !== 'all' ||
            onlyMeterUpdated) && (
              <div className={styles.mapSidePanel}>
                <div className={styles.mapSidePanelHeader}>
                  Resultados filtrados ({filteredLiveData.length})
                </div>
                <div className={styles.mapSidePanelList}>
                  {filteredLiveData.length === 0 ? (
                    <div className={styles.emptyChartState}>Sin resultados</div>
                  ) : (
                    filteredLiveData.slice(0, 100).map((conn) => (
                      <div
                        key={conn.connectionId}
                        className={`${styles.mapSidePanelItem} ${selectedPin?.connectionId === conn.connectionId ? styles.activeItem : ''}`}
                        onClick={() => setSelectedPin(conn)}
                      >
                        <div className={styles.itemHeader}>
                          <span className={styles.itemTitle}>
                            Acometida {conn.cadastralKey}
                          </span>
                          <span
                            className={styles.itemDot}
                            style={{
                              backgroundColor: conn.markerColor || '#ef4444'
                            }}
                          />
                        </div>
                        <div className={styles.itemBody}>
                          <div className={styles.itemRow}>
                            <span className={styles.itemLabel}>Cliente:</span>
                            <span className={styles.itemVal}>
                              {conn.clientName}
                            </span>
                          </div>
                          <div className={styles.itemRow}>
                            <span className={styles.itemLabel}>Sector:</span>
                            <span className={styles.itemVal}>{conn.sector}</span>
                          </div>
                          <div className={styles.itemRow}>
                            <span className={styles.itemLabel}>Fachada:</span>
                            <span className={styles.itemVal}>
                              {conn.hasFacade ? 'Sí' : 'No'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          <div className={styles.mapContainer}>
            {liveData.length === 0 && isLoading ? (
              <div className={styles.loadingWrapper}>
                <Activity
                  size={24}
                  className="animate-spin"
                  style={{ marginRight: '0.5rem' }}
                />
                <span>Cargando mapa de avance...</span>
              </div>
            ) : (
              <APIProvider
                apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''}
                libraries={['marker']}
              >
                <Map
                  key={`dashboard-live-map-${theme}`}
                  colorScheme={theme === 'dark' ? 'DARK' : 'LIGHT'}
                  mapId={
                    import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID'
                  }
                  defaultCenter={
                    liveData.length > 0
                      ? {
                        lat: Number(liveData[0].latitude),
                        lng: Number(liveData[0].longitude)
                      }
                      : {
                        lat: FALLBACK_CENTER_ANTONIO_ANTE.lat,
                        lng: FALLBACK_CENTER_ANTONIO_ANTE.lng
                      }
                  }
                  defaultZoom={13}
                  gestureHandling="greedy"
                  disableDefaultUI={false}
                  rotateControl={false}
                  mapTypeControl={true}
                  mapTypeControlOptions={{
                    position: ControlPosition.BOTTOM_RIGHT
                  }}
                  streetViewControl={true}
                  streetViewControlOptions={{
                    position: ControlPosition.RIGHT_BOTTOM
                  }}
                  zoomControl={true}
                  zoomControlOptions={{
                    position: ControlPosition.RIGHT_BOTTOM
                  }}
                  fullscreenControl={false}
                  onCameraChanged={(ev) => {
                    const now = Date.now();
                    if (now - lastBoundsUpdateRef.current > 120) {
                      if (ev.detail.bounds) {
                        setVisibleBounds(ev.detail.bounds);
                      }
                      lastBoundsUpdateRef.current = now;
                    }
                  }}
                  onClick={() => setSelectedPin(null)}
                  style={{ width: '100%', height: '100%' }}
                >
                  <MapController selectedPin={selectedPin} />
                  {visibleMapConnections.map((conn) => {
                    const isSelected =
                      selectedPin?.connectionId === conn.connectionId;
                    const isHovered = hoveredPinId === conn.connectionId;
                    const markerColor = conn.markerColor || '#ef4444';

                    return (
                      <AdvancedMarker
                        key={conn.connectionId}
                        position={{
                          lat: Number(conn.latitude),
                          lng: Number(conn.longitude)
                        }}
                        title={`Clave Catastral: ${conn.cadastralKey}`}
                        anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM_CENTER}
                        zIndex={isSelected ? 1000 : 1}
                        onClick={() => {
                          setHoveredPinId(null);
                          setSelectedPin(conn);
                        }}
                        onMouseEnter={() => setHoveredPinId(conn.connectionId)}
                        onMouseLeave={() =>
                          setHoveredPinId((prev) =>
                            prev === conn.connectionId ? null : prev
                          )
                        }
                      >
                        <button
                          type="button"
                          className={`${styles.mapAdvancedMarker} ${isSelected ? styles.mapAdvancedMarkerSelected : ''}`}
                          style={
                            {
                              '--marker-color': markerColor
                            } as React.CSSProperties
                          }
                          aria-label={`Acometida ${conn.cadastralKey}`}
                        >
                          <span className={styles.mapAdvancedMarkerPin} />
                          <span className={styles.mapAdvancedMarkerDot} />
                          {isSelected && (
                            <span className={styles.mapAdvancedMarkerPulse} />
                          )}
                          {isHovered && !isSelected && (
                            <span
                              className={styles.mapAdvancedMarkerTooltip}
                            >
                              {conn.cadastralKey}
                            </span>
                          )}
                        </button>
                      </AdvancedMarker>
                    );
                  })}

                  {selectedPin && (
                    <InfoWindow
                      position={{
                        lat: Number(selectedPin.latitude),
                        lng: Number(selectedPin.longitude)
                      }}
                      pixelOffset={[0, -30]}
                      onCloseClick={() => setSelectedPin(null)}
                    >
                      <div className={styles.infoWindowContent}>
                        <div className={styles.infoWindowHeader}>
                          <MapPin
                            size={16}
                            color={selectedPin.markerColor || '#ef4444'}
                          />
                          <h4 className={styles.infoWindowTitle}>
                            Acometida {selectedPin.cadastralKey}
                          </h4>
                        </div>

                        <div className={styles.infoWindowDivider} />

                        <div className={styles.infoWindowBody}>
                          <div className={styles.infoWindowRow}>
                            <span className={styles.infoWindowLabel}>ID:</span>
                            <span className={styles.infoWindowVal}>
                              {selectedPin.connectionId}
                            </span>
                          </div>

                          <div className={styles.infoWindowRow}>
                            <span className={styles.infoWindowLabel}>
                              Cliente:
                            </span>
                            <span className={styles.infoWindowVal}>
                              {selectedPin.clientName}
                            </span>
                          </div>

                          <div className={styles.infoWindowRow}>
                            <span className={styles.infoWindowLabel}>
                              Dirección:
                            </span>
                            <span className={styles.infoWindowVal}>
                              {selectedPin.address ||
                                'Sin dirección registrada'}
                            </span>
                          </div>

                          <div className={styles.infoWindowRow}>
                            <span className={styles.infoWindowLabel}>
                              Ubicación:
                            </span>
                            <span className={styles.infoWindowVal}>
                              Sector {selectedPin.sector} | Zona{' '}
                              {selectedPin.zoneId}
                            </span>
                          </div>

                          <div className={styles.infoWindowRow}>
                            <span className={styles.infoWindowLabel}>
                              Campo:
                            </span>
                            <span className={styles.infoWindowVal}>
                              <Camera
                                size={12}
                                style={{ display: 'inline', marginRight: 3 }}
                              />
                              {selectedPin.hasFacade
                                ? 'Con fachada'
                                : 'Sin fachada'}{' '}
                              ·{' '}
                              <Gauge
                                size={12}
                                style={{ display: 'inline', marginRight: 3 }}
                              />
                              {selectedPin.meterUpdated
                                ? 'Med. Act.'
                                : 'Med. Pend.'}
                              {selectedPin.hasRouteLocation && (
                                <>
                                  {' '}
                                  ·{' '}
                                  <Navigation
                                    size={12}
                                    style={{ display: 'inline' }}
                                  />{' '}
                                  Ruta
                                </>
                              )}
                            </span>
                          </div>

                          <div className={styles.infoWindowRow}>
                            <span className={styles.infoWindowLabel}>
                              Actualizado:
                            </span>
                            <span className={styles.infoWindowVal}>
                              {new Date(
                                selectedPin.lastUpdated
                              ).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div
                          className={styles.infoWindowBadge}
                          style={{
                            backgroundColor: selectedPin.markerColor,
                            marginTop: '0.25rem'
                          }}
                        >
                          {selectedPin.statusCategory}
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </Map>
              </APIProvider>
            )}

            {/* Botón de pantalla completa sobre el contenedor completo (mantiene filtros, panel y leyenda) */}
            <MapFullscreenButton
              isFullscreen={isFullscreen}
              isSupported={isFullscreenSupported}
              onToggle={toggleFullscreen}
              variant="floating"
              position="top-right"
            />

            {/* Leyenda flotante colapsable sobre el mapa (estilo SCADA / Tanques) */}
            <ConnectionMapLegendPanel
              title="Leyenda de Avance"
              groups={legendGroups}
              isExpanded={overlayState.dashboardLegend}
              onToggle={handleToggleDashboardLegend}
              expandLabel="Maximizar leyenda de avance catastral"
              collapseLabel="Minimizar leyenda de avance catastral"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
