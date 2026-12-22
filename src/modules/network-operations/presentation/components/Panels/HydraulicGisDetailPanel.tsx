import React from 'react';
import {
  Compass,
  ExternalLink,
  Home,
  Lock,
  MapPin,
  Radar,
  Unlock
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type { ConnectionWithProperty } from '@/modules/connections/service-connections/domain/models/Connection';
import type { GeoJsonFeature } from '../../../domain/models/GeoJsonFeature';
import type {
  AffectedConnectionGeoJsonFeature,
  HydraulicMapFeature,
  NearbyValveResponse,
  ValveDetailResponse,
  ZoningZoneDetailResponse
} from '../../../domain/models/HydraulicGis';
import type { ValveClosureSimulationImpact } from '../../../domain/models/HydraulicSimulation';
import { HydraulicGisVisualPolicy } from '../../../domain/services/HydraulicGisVisualPolicy';
import { NodeClassifier } from '../../../domain/services/NodeClassifier';
import { HydraulicGisPanelShell } from './HydraulicGisPanelShell';
import { HydraulicGisModalWorkspace } from './HydraulicGisModalWorkspace';
import shellStyles from './HydraulicGisPanelShell.module.css';
import panelStyles from './ScadaPanels.module.css';
import gisStyles from './HydraulicGisControlPanel.module.css';

export interface HydraulicGisDetailPanelProps {
  readonly selectedFeature: HydraulicMapFeature | null;
  readonly selectedTankFeature?: GeoJsonFeature | null;
  readonly selectedAffectedConnection?: AffectedConnectionGeoJsonFeature | null;
  readonly connectionDetails?: ConnectionWithProperty | null;
  readonly loadingConnection?: boolean;
  readonly errorConnection?: string | null;
  readonly zoneDetail: ZoningZoneDetailResponse | null;
  readonly valveDetail: ValveDetailResponse | null;
  readonly nearbyValves: readonly NearbyValveResponse[];
  readonly simulationImpact: ValveClosureSimulationImpact;
  readonly loadingDetail: boolean;
  readonly loadingNearby: boolean;
  readonly errorDetail: string | null;
  readonly isExpanded: boolean;
  readonly isModalOpen?: boolean;
  readonly onOpenModal?: () => void;
  readonly onCloseModal?: () => void;
  readonly onToggle: () => void;
  readonly onClearSelection: () => void;
  readonly onToggleValveClosure: (code: string) => void;
  readonly onOpenValve: (code: string) => void;
  readonly onCloseZoneValves?: (zoneId: number) => void;
  readonly onOpenZoneValves?: (zoneId: number) => void;
  readonly onFindNearby: (latitude: number, longitude: number) => void;
  readonly onSelectNearbyValve: (code: string) => void;
}

export const HydraulicGisDetailPanel: React.FC<
  HydraulicGisDetailPanelProps
> = ({
  selectedFeature,
  selectedTankFeature = null,
  selectedAffectedConnection = null,
  connectionDetails = null,
  loadingConnection = false,
  errorConnection = null,
  zoneDetail,
  valveDetail,
  nearbyValves,
  simulationImpact,
  loadingDetail,
  loadingNearby,
  errorDetail,
  isExpanded,
  isModalOpen = false,
  onOpenModal,
  onCloseModal,
  onToggle,
  onClearSelection,
  onToggleValveClosure,
  onOpenValve,
  onCloseZoneValves,
  onOpenZoneValves,
  onFindNearby,
  onSelectNearbyValve
}) => {
  const isModalMode = isModalOpen;
  const hasSelection = Boolean(
    selectedFeature || selectedTankFeature || selectedAffectedConnection
  );

  if (!hasSelection && !errorDetail) {
    return null;
  }

  const isZone =
    selectedFeature !== null &&
    HydraulicGisVisualPolicy.isZoningFeature(selectedFeature);
  const isValve =
    selectedFeature !== null &&
    HydraulicGisVisualPolicy.isValveFeature(selectedFeature);
  const isConnection =
    !selectedFeature &&
    !selectedTankFeature &&
    selectedAffectedConnection !== null;
  const isTank = !selectedFeature && selectedTankFeature !== null;

  const title = isZone
    ? 'Detalle de Zonificación'
    : isValve
      ? 'Detalle de Válvula'
      : isConnection
        ? 'Acometida Afectada'
        : isTank
          ? 'Detalle de Instalación'
          : 'Detalle de Elemento GIS';
  const modalDescription = isZone
    ? 'Información técnica del polígono de zonificación, válvulas asociadas y estado de corte simulado'
    : isValve
      ? 'Ficha técnica de la válvula, estado operativo simulado y búsqueda de válvulas cercanas'
      : isConnection
        ? 'Ficha de la acometida domiciliaria afectada por el corte de válvula simulado'
        : isTank
          ? 'Datos geográficos y clasificación de planta, tanque o estación de bombeo'
          : 'Selecciona una zona, válvula o instalación directamente en el mapa para ver su detalle';
  const minimizedSummary = selectedFeature
    ? selectedFeature.properties.code
    : isConnection
      ? selectedAffectedConnection.properties.cadastralKey
      : (selectedTankFeature?.properties.code ??
        selectedTankFeature?.properties.name ??
        'GIS');

  const affectedZoneInfo =
    isZone && selectedFeature
      ? simulationImpact.affectedZones.find(
          (z) => z.zoneId === selectedFeature.properties.zoneId
        ) ?? null
      : null;

  const isSelectedValveClosed =
    isValve && selectedFeature
      ? simulationImpact.closedValveCodes.has(
          selectedFeature.properties.code.toUpperCase()
        )
      : false;

  const tankLat =
    isTank &&
    selectedTankFeature.geometry.type === 'Point' &&
    selectedTankFeature.geometry.coordinates.length >= 2
      ? selectedTankFeature.geometry.coordinates[1]
      : null;
  const tankLng =
    isTank &&
    selectedTankFeature.geometry.type === 'Point' &&
    selectedTankFeature.geometry.coordinates.length >= 2
      ? selectedTankFeature.geometry.coordinates[0]
      : null;

  const activeLat = isZone
    ? zoneDetail?.centroidLatitude ?? null
    : isValve
      ? valveDetail?.latitude ?? selectedFeature.properties.latitude
      : isConnection
        ? selectedAffectedConnection.properties.latitude
        : tankLat;

  const activeLng = isZone
    ? zoneDetail?.centroidLongitude ?? null
    : isValve
      ? valveDetail?.longitude ?? selectedFeature.properties.longitude
      : isConnection
        ? selectedAffectedConnection.properties.longitude
        : tankLng;

  const modalFooter = isModalMode ? (
    <div className={shellStyles.modalFooterBar}>
      {hasSelection && (
        <Button
          type="button"
          size="xs"
          variant="outline"
          color="red"
          onClick={() => {
            onClearSelection();
            onCloseModal?.();
          }}
        >
          Limpiar selección
        </Button>
      )}
      <Button
        type="button"
        size="xs"
        variant="secondary"
        onClick={onCloseModal ?? onToggle}
      >
        Cerrar
      </Button>
    </div>
  ) : undefined;

  return (
    <HydraulicGisPanelShell
      title={title}
      modalDescription={modalDescription}
      icon={
        isZone ? (
          <Compass size={15} />
        ) : isConnection ? (
          <Home size={15} color="#f97316" />
        ) : (
          <MapPin size={15} />
        )
      }
      modalIcon={
        isZone ? (
          <Compass size={20} color="#ffffff" />
        ) : isConnection ? (
          <Home size={20} color="#ffffff" />
        ) : (
          <MapPin size={20} color="#ffffff" />
        )
      }
      modalHeaderColor="teal"
      modalSize="xxl"
      isExpanded={isExpanded}
      onToggle={onToggle}
      isModalOpen={isModalOpen}
      onOpenModal={onOpenModal}
      onCloseModal={onCloseModal}
      openModalLabel={`Abrir ${title.toLowerCase()} en modal`}
      overlayClassName={`${isExpanded ? panelStyles.panelExpanded : panelStyles.panelMinimized} ${panelStyles.activeNodePanel}`}
      minimizedSummary={minimizedSummary}
      expandLabel={`Maximizar ${title}`}
      collapseLabel={`Minimizar ${title}`}
      modalFooter={modalFooter}
    >
      {errorDetail && (
        <div className={panelStyles.errorNote}>{errorDetail}</div>
      )}

      {loadingDetail && (
        <div className={panelStyles.mutedNote}>Cargando detalle GIS...</div>
      )}

      {!hasSelection && !loadingDetail && !errorDetail && (
        <div className={gisStyles.emptyDetailState}>
          <span className={gisStyles.emptyDetailIcon} aria-hidden="true">
            <Compass size={22} />
          </span>
          <h4 className={gisStyles.emptyDetailTitle}>
            Ningún elemento seleccionado
          </h4>
          <p className={gisStyles.emptyDetailHint}>
            Haz clic sobre una zona hidráulica, una válvula reguladora o de
            control, o un tanque/planta en el mapa para inspeccionar su ficha
            técnica completa aquí.
          </p>
        </div>
      )}

      {selectedFeature && isZone && (
        <>
          {affectedZoneInfo ? (
            <div className={gisStyles.alertBox}>
              <span className={gisStyles.alertBoxTitle}>
                Zona afectada por corte simulado
              </span>
              <span className={gisStyles.alertBoxSub}>
                Válvulas cerradas en esta zona:
              </span>
              <div className={gisStyles.closedValveList}>
                {affectedZoneInfo.closedValveCodes.map((code) => (
                  <div key={code} className={gisStyles.closedValveRow}>
                    <span className={gisStyles.closedValveCode}>{code}</span>
                    <button
                      type="button"
                      className={gisStyles.reopenBtn}
                      onClick={() => onOpenValve(code)}
                    >
                      Abrir
                    </button>
                  </div>
                ))}
              </div>
              {onOpenZoneValves && (
                <Button
                  className={panelStyles.actionBtn}
                  variant="outline"
                  color="teal"
                  size="sm"
                  leftIcon={<Unlock size={14} />}
                  onClick={() =>
                    onOpenZoneValves(selectedFeature.properties.zoneId)
                  }
                >
                  Restaurar zona (Abrir todas)
                </Button>
              )}
            </div>
          ) : (
            onCloseZoneValves &&
            selectedFeature.properties.totalValvesCount > 0 && (
              <Button
                className={panelStyles.actionBtn}
                variant="outline"
                color="red"
                size="sm"
                leftIcon={<Lock size={14} />}
                onClick={() =>
                  onCloseZoneValves(selectedFeature.properties.zoneId)
                }
              >
                Simular corte en zona (cerrar{' '}
                {selectedFeature.properties.totalValvesCount} válvulas)
              </Button>
            )
          )}

          <div className={panelStyles.statRow}>
            <span>Código Zona</span>
            <span className={panelStyles.valueMonospace}>
              {selectedFeature.properties.code}
            </span>
          </div>
          <div className={panelStyles.statRow}>
            <span>Sector</span>
            <span className={panelStyles.highlightBlue}>
              {selectedFeature.properties.sector}
            </span>
          </div>
          {selectedFeature.properties.areaHectares !== null && (
            <div className={panelStyles.statRow}>
              <span>Área</span>
              <span>
                {selectedFeature.properties.areaHectares.toFixed(2)} ha
              </span>
            </div>
          )}
          <div className={panelStyles.statRow}>
            <span>Perímetro</span>
            <span>
              {Math.round(selectedFeature.properties.perimeterMeters)} m
            </span>
          </div>
          <div className={panelStyles.statRow}>
            <span>Válvulas en Zona</span>
            <span className={panelStyles.highlightGlow}>
              {selectedFeature.properties.regulatingValvesCount} reg ·{' '}
              {selectedFeature.properties.controlValvesCount} ctrl
            </span>
          </div>
          {selectedFeature.properties.autoClosed && (
            <div className={panelStyles.statRow}>
              <span>Cierre CAD</span>
              <span className={gisStyles.warningBadge}>
                Autocerrado ({selectedFeature.properties.closureGapMeters} m)
              </span>
            </div>
          )}

          {zoneDetail && zoneDetail.relatedHydraulicSectors.length > 0 && (
            <>
              <div className={panelStyles.sectionDivider} />
              <div className={gisStyles.section}>
                <span className={gisStyles.sectionLabel}>
                  Cobertura sector hidrométrico
                </span>
                {zoneDetail.relatedHydraulicSectors.map((overlap) => (
                  <div
                    key={overlap.hydraulicSectorId}
                    className={panelStyles.statRow}
                  >
                    <span>{overlap.code}</span>
                    <span className={gisStyles.overlapTag}>
                      {overlap.coveredPercentage}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {selectedFeature && isValve && (
        <>
          <div className={panelStyles.statRow}>
            <span>Estado Simulado</span>
            <span
              className={
                isSelectedValveClosed
                  ? gisStyles.statusBadgeClosed
                  : gisStyles.statusBadgeOpen
              }
            >
              {isSelectedValveClosed ? 'CERRADA (Corte)' : 'ABIERTA (Normal)'}
            </span>
          </div>

          <Button
            className={panelStyles.actionBtn}
            variant="outline"
            color={isSelectedValveClosed ? 'teal' : 'red'}
            size="sm"
            leftIcon={
              isSelectedValveClosed ? (
                <Unlock size={14} />
              ) : (
                <Lock size={14} />
              )
            }
            onClick={() => onToggleValveClosure(selectedFeature.properties.code)}
          >
            {isSelectedValveClosed
              ? 'Abrir válvula (Restaurar zona)'
              : 'Cerrar válvula (Simular corte)'}
          </Button>

          <div className={panelStyles.sectionDivider} />

          <div className={panelStyles.statRow}>
            <span>Código</span>
            <span className={panelStyles.valueMonospace}>
              {selectedFeature.properties.code}
            </span>
          </div>
          <div className={panelStyles.statRow}>
            <span>Tipo</span>
            <span className={panelStyles.highlightBlue}>
              {selectedFeature.properties.valveType === 'regulating'
                ? `Reguladora ${selectedFeature.properties.diameter ?? ''}`.trim()
                : 'Válvula de Control'}
            </span>
          </div>
          <div className={panelStyles.statRow}>
            <span>Sector</span>
            <span>{selectedFeature.properties.sector ?? 'Sin sector'}</span>
          </div>
          {selectedFeature.properties.zoneCode && (
            <div className={panelStyles.statRow}>
              <span>Zona Afectable</span>
              <span className={panelStyles.valueMonospace}>
                {selectedFeature.properties.zoneCode}
              </span>
            </div>
          )}
          <div className={panelStyles.statRow}>
            <span>Coordenadas</span>
            <span className={panelStyles.valueMonospace}>
              {selectedFeature.properties.latitude.toFixed(6)},{' '}
              {selectedFeature.properties.longitude.toFixed(6)}
            </span>
          </div>
          {selectedFeature.properties.onZoneBoundary && (
            <div className={panelStyles.statRow}>
              <span>Posición</span>
              <span className={gisStyles.warningBadge}>
                En borde ({selectedFeature.properties.distanceToZoneMeters} m)
              </span>
            </div>
          )}
          <a
            href={`https://www.google.com/maps?q=${selectedFeature.properties.latitude},${selectedFeature.properties.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none' }}
          >
            <Button
              className={panelStyles.actionBtn}
              variant="outline"
              size="sm"
              leftIcon={<ExternalLink size={14} />}
            >
              Abrir en Google Maps
            </Button>
          </a>
        </>
      )}

      {isConnection && selectedAffectedConnection && (
        <>
          <div className={gisStyles.alertBox}>
            <span className={gisStyles.alertBoxTitle}>
              Sin servicio en corte simulado
            </span>
            <span className={gisStyles.alertBoxSub}>
              Válvula(s) cerrada(s):{' '}
              <strong>
                {selectedAffectedConnection.properties.closedValveCodes.join(
                  ', '
                )}
              </strong>
            </span>
          </div>

          <div className={panelStyles.statRow}>
            <span>Clave Catastral</span>
            <span className={panelStyles.valueMonospace}>
              {selectedAffectedConnection.properties.cadastralKey}
            </span>
          </div>
          {selectedAffectedConnection.properties.meterNumber && (
            <div className={panelStyles.statRow}>
              <span>Medidor</span>
              <span className={panelStyles.valueMonospace}>
                {selectedAffectedConnection.properties.meterNumber}
              </span>
            </div>
          )}
          <div className={panelStyles.statRow}>
            <span>Zona / Sector</span>
            <span className={panelStyles.highlightBlue}>
              {selectedAffectedConnection.properties.zoneCode} ·{' '}
              {selectedAffectedConnection.properties.sector}
            </span>
          </div>
          {selectedAffectedConnection.properties.address && (
            <div className={panelStyles.statRow}>
              <span>Dirección</span>
              <span className={panelStyles.valueRight}>
                {selectedAffectedConnection.properties.address}
              </span>
            </div>
          )}
          {selectedAffectedConnection.properties.suppliedByTank && (
            <div className={panelStyles.statRow}>
              <span>Tanque Abastecedor</span>
              <span className={panelStyles.highlightGlow}>
                {selectedAffectedConnection.properties.suppliedByTank}
              </span>
            </div>
          )}

          <div className={panelStyles.sectionDivider} />
          {loadingConnection ? (
            <div className={panelStyles.mutedNote}>
              Cargando datos del cliente...
            </div>
          ) : errorConnection ? (
            <div className={panelStyles.errorNote}>{errorConnection}</div>
          ) : connectionDetails ? (
            <>
              <div className={panelStyles.statRow}>
                <span>Titular</span>
                <span className={panelStyles.valueStrong}>
                  {connectionDetails.person
                    ? `${connectionDetails.person.firstName} ${connectionDetails.person.lastName}`
                    : connectionDetails.company
                      ? connectionDetails.company.businessName
                      : 'N/A'}
                </span>
              </div>
              <div className={panelStyles.statRow}>
                <span>Estado</span>
                <span
                  className={
                    connectionDetails.connectionStatus === 'ACTIVO'
                      ? panelStyles.statusOk
                      : ''
                  }
                >
                  {connectionDetails.connectionStatus}
                </span>
              </div>
              <div className={panelStyles.statRow}>
                <span>Tarifa</span>
                <span>{connectionDetails.connectionRateName || 'N/A'}</span>
              </div>
            </>
          ) : null}

          <a
            href={`https://www.google.com/maps?q=${selectedAffectedConnection.properties.latitude},${selectedAffectedConnection.properties.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none' }}
          >
            <Button
              className={panelStyles.actionBtn}
              variant="outline"
              size="sm"
              leftIcon={<ExternalLink size={14} />}
            >
              Abrir en Google Maps
            </Button>
          </a>
        </>
      )}

      {isTank && selectedTankFeature && (
        <>
          <div className={panelStyles.statRow}>
            <span>Tipo</span>
            <span className={panelStyles.highlightBlue}>
              {NodeClassifier.getDisplayName(selectedTankFeature)}
            </span>
          </div>
          {selectedTankFeature.properties.code && (
            <div className={panelStyles.statRow}>
              <span>Código</span>
              <span className={panelStyles.valueMonospace}>
                {selectedTankFeature.properties.code}
              </span>
            </div>
          )}
          <div className={panelStyles.statRow}>
            <span>Nombre</span>
            <span className={panelStyles.valueStrong}>
              {selectedTankFeature.properties.name ?? 'Sin nombre'}
            </span>
          </div>
          {selectedTankFeature.properties.suppliedByTank && (
            <div className={panelStyles.statRow}>
              <span>Planta / Tanque</span>
              <span className={panelStyles.highlightGlow}>
                {selectedTankFeature.properties.suppliedByTank}
              </span>
            </div>
          )}
          {selectedTankFeature.properties.areaHectares !== undefined && (
            <div className={panelStyles.statRow}>
              <span>Área Cobertura</span>
              <span>{selectedTankFeature.properties.areaHectares} ha</span>
            </div>
          )}
          {selectedTankFeature.properties.activeConnectionsCount !==
            undefined && (
            <div className={panelStyles.statRow}>
              <span>Acometidas Activas</span>
              <span className={panelStyles.valueMonospace}>
                {selectedTankFeature.properties.activeConnectionsCount}
              </span>
            </div>
          )}
          {selectedTankFeature.properties.estimatedPopulation !== undefined && (
            <div className={panelStyles.statRow}>
              <span>Población Estimada</span>
              <span>
                {selectedTankFeature.properties.estimatedPopulation} hab.
              </span>
            </div>
          )}
          {selectedTankFeature.properties.endowmentLHabDay !== undefined && (
            <div className={panelStyles.statRow}>
              <span>Dotación</span>
              <span>
                {selectedTankFeature.properties.endowmentLHabDay} l/hab/día
              </span>
            </div>
          )}
          {tankLat !== null && tankLng !== null && (
            <>
              <div className={panelStyles.statRow}>
                <span>Coordenadas</span>
                <span className={panelStyles.valueMonospace}>
                  {tankLat.toFixed(6)}, {tankLng.toFixed(6)}
                </span>
              </div>
              <a
                href={`https://www.google.com/maps?q=${tankLat},${tankLng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <Button
                  className={panelStyles.actionBtn}
                  variant="outline"
                  size="sm"
                  leftIcon={<ExternalLink size={14} />}
                >
                  Abrir en Google Maps
                </Button>
              </a>
            </>
          )}
        </>
      )}

      {!isModalMode && (
        <>
          {activeLat !== null && activeLng !== null && (
            <Button
              className={panelStyles.actionBtn}
              variant="outline"
              color="teal"
              size="sm"
              leftIcon={<Radar size={14} />}
              disabled={loadingNearby}
              onClick={() => onFindNearby(activeLat, activeLng)}
            >
              {loadingNearby
                ? 'Buscando cercanas...'
                : 'Buscar válvulas cercanas (500 m)'}
            </Button>
          )}

          {nearbyValves.length > 0 && (
            <div className={gisStyles.nearbyList}>
              {nearbyValves.map((valve) => (
                <button
                  key={valve.code}
                  type="button"
                  className={gisStyles.nearbyItem}
                  onClick={() => onSelectNearbyValve(valve.code)}
                >
                  <span>
                    <strong>{valve.code}</strong>{' '}
                    {valve.diameter ? `(${valve.diameter})` : '(Ctrl)'}
                  </span>
                  <span className={panelStyles.valueMonospace}>
                    {Math.round(valve.distanceMeters)} m
                  </span>
                </button>
              ))}
            </div>
          )}

          <Button
            className={panelStyles.actionBtn}
            onClick={onClearSelection}
            variant="dashed"
            size="sm"
          >
            Cerrar
          </Button>
        </>
      )}

      {isModalMode && (
        <HydraulicGisModalWorkspace
          primaryTitle="Contexto Espacial y Cobertura"
          primaryIcon={<Compass size={14} />}
          primaryBadge={minimizedSummary}
          primaryContent={
            <>
              {isZone && zoneDetail && zoneDetail.relatedHydraulicSectors.length > 0 ? (
                <div className={gisStyles.section}>
                  <span className={gisStyles.sectionLabel}>
                    Cobertura en sectores hidrométricos (Tanques)
                  </span>
                  {zoneDetail.relatedHydraulicSectors.map((overlap) => (
                    <div
                      key={overlap.hydraulicSectorId}
                      className={panelStyles.statRow}
                    >
                      <span>
                        <strong>{overlap.code}</strong> · {overlap.name}
                      </span>
                      <span className={gisStyles.overlapTag}>
                        {overlap.coveredPercentage}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={panelStyles.mutedNote}>
                  Usa el panel de la derecha para consultar válvulas cercanas en
                  un radio de 500 metros alrededor del elemento seleccionado.
                </div>
              )}
            </>
          }
          secondaryTitle="Válvulas Cercanas (Radio 500 m)"
          secondaryIcon={<Radar size={14} />}
          secondaryBadge={`${nearbyValves.length} encontradas`}
          secondaryContent={
            <>
              {activeLat !== null && activeLng !== null && (
                <Button
                  className={panelStyles.actionBtn}
                  variant="outline"
                  color="teal"
                  size="sm"
                  leftIcon={<Radar size={14} />}
                  disabled={loadingNearby}
                  onClick={() => onFindNearby(activeLat, activeLng)}
                >
                  {loadingNearby
                    ? 'Buscando cercanas...'
                    : 'Buscar válvulas cercanas (500 m)'}
                </Button>
              )}

              {nearbyValves.length > 0 ? (
                <div
                  className={`${gisStyles.nearbyList} ${gisStyles.nearbyListModal}`}
                >
                  {nearbyValves.map((valve) => (
                    <button
                      key={valve.code}
                      type="button"
                      className={gisStyles.nearbyItem}
                      onClick={() => onSelectNearbyValve(valve.code)}
                    >
                      <span>
                        <strong>{valve.code}</strong>{' '}
                        {valve.diameter ? `(${valve.diameter})` : '(Ctrl)'}{' '}
                        {valve.sector ? `· ${valve.sector}` : ''}
                      </span>
                      <span className={panelStyles.valueMonospace}>
                        {Math.round(valve.distanceMeters)} m
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className={panelStyles.mutedNote}>
                  Presiona el botón superior para calcular las válvulas más
                  próximas mediante PostGIS.
                </div>
              )}
            </>
          }
        />
      )}
    </HydraulicGisPanelShell>
  );
};
