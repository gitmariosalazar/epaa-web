import React, { useMemo } from 'react';
import { BarChart3, FileSpreadsheet, Home, Info } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type { ConnectionWithProperty } from '@/modules/connections/service-connections/domain/models/Connection';
import type { GeoJsonFeature } from '../../../domain/models/GeoJsonFeature';
import type { ScadaTelemetryResponse } from '../../../domain/models/ScadaTelemetry';
import { NodeClassifier } from '../../../domain/services/NodeClassifier';
import { CollapsibleOverlayPanel } from './CollapsibleOverlayPanel';
import styles from './ScadaPanels.module.css';
import { truncateText } from '@/shared/utils/text/truncate-text';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';

export interface ScadaNodeDetailPanelProps {
  selectedNode: GeoJsonFeature | null;
  relatedConnectionsCount: number;
  scadaData: ScadaTelemetryResponse[];
  connectionDetails: ConnectionWithProperty | null;
  loadingConnection: boolean;
  errorConnection: string | null;
  isExpanded: boolean;
  onToggle: () => void;
  onClearSelection: () => void;
  onOpenConnectionsModal: () => void;
  analyticsTankCode?: string | null;
  onOpenMonthlySummaryModal?: () => void;
  onOpenConnectionsDetailModal?: () => void;
}

function resolveNodeScadaTelemetry(
  node: GeoJsonFeature,
  scadaData: ScadaTelemetryResponse[]
): ScadaTelemetryResponse | null {
  const nodeType = node.properties.nodeType;
  const isFacility =
    NodeClassifier.isPlant(node) ||
    NodeClassifier.isTank(node) ||
    NodeClassifier.isPump(node);

  if (isFacility && node.id !== undefined) {
    const nodeIdStr = String(node.id).split('_')[1];
    return scadaData.find((s) => s.tankId.toString() === nodeIdStr) ?? null;
  }

  if (
    (nodeType === 'CONNECTION' || NodeClassifier.isHydraulicSector(node)) &&
    node.properties.suppliedByTank
  ) {
    return (
      scadaData.find((s) => s.tankName === node.properties.suppliedByTank) ??
      null
    );
  }

  return null;
}

/**
 * Presentation component dedicated exclusively to displaying telemetry and
 * operational metadata for the currently selected SCADA network node. (SRP)
 */
export const ScadaNodeDetailPanel: React.FC<ScadaNodeDetailPanelProps> = ({
  selectedNode,
  relatedConnectionsCount,
  scadaData,
  connectionDetails,
  loadingConnection,
  errorConnection,
  isExpanded,
  onToggle,
  onClearSelection,
  onOpenConnectionsModal,
  analyticsTankCode,
  onOpenMonthlySummaryModal,
  onOpenConnectionsDetailModal
}) => {
  const scadaInfo = useMemo(() => {
    if (!selectedNode) return null;
    return resolveNodeScadaTelemetry(selectedNode, scadaData);
  }, [selectedNode, scadaData]);

  const panelTitle = selectedNode ? 'Detalle del Nodo' : 'Selección';
  const minimizedBadge = selectedNode
    ? selectedNode.properties.name ||
    selectedNode.properties.code ||
    NodeClassifier.getDisplayName(selectedNode)
    : undefined;

  return (
    <CollapsibleOverlayPanel
      title={panelTitle}
      icon={<Info size={15} />}
      isExpanded={isExpanded}
      onToggle={onToggle}
      className={`${isExpanded ? styles.panelExpanded : styles.panelMinimized} ${selectedNode ? styles.activeNodePanel : ''
        }`.trim()}
      minimizedSummary={minimizedBadge}
      expandLabel={`Maximizar ${panelTitle}`}
      collapseLabel={`Minimizar ${panelTitle}`}
    >
      {selectedNode ? (
        <>
          <div className={styles.statRow}>
            <span>Tipo</span>
            <span className={styles.highlightBlue}>
              {NodeClassifier.getDisplayName(selectedNode)}
            </span>
          </div>
          <div className={styles.statRow}>
            <span>Código:</span>
            <span>
              {selectedNode.properties.code ||
                selectedNode.properties.name ||
                'N/A'}
            </span>
          </div>
          <div className={styles.statRow}>
            <span >Nombre:</span>
            <span className={styles.highlightBlue}>
              {selectedNode.properties.name ||
                selectedNode.properties.code ||
                'N/A'}
            </span>
          </div>
          {selectedNode.properties.cadastralKey && (
            <div className={styles.statRow}>
              <span>Clave Catastral</span>
              <span>{selectedNode.properties.cadastralKey}</span>
            </div>
          )}
          {selectedNode.properties.suppliedByTank && (
            <div className={styles.statRow}>
              <span>Abastecido Por</span>
              <span className={styles.highlightGlow}>
                {selectedNode.properties.suppliedByTank}
              </span>
            </div>
          )}
          {selectedNode.properties.distanceInMeters && (
            <div className={styles.statRow}>
              <span>Distancia</span>
              <span>
                {Math.round(selectedNode.properties.distanceInMeters)} m
              </span>
            </div>
          )}

          {NodeClassifier.isHydraulicSector(selectedNode) && (
            <>
              {selectedNode.properties.code && (
                <div className={styles.statRow}>
                  <span>Código DMA</span>
                  <span>{selectedNode.properties.code}</span>
                </div>
              )}
              {selectedNode.properties.areaHectares !== undefined && (
                <div className={styles.statRow}>
                  <span>Área de Cobertura</span>
                  <span className={styles.highlightBlue}>
                    {selectedNode.properties.areaHectares} ha
                  </span>
                </div>
              )}
              {selectedNode.properties.activeConnectionsCount !== undefined && (
                <div className={styles.statRow}>
                  <span>Acometidas en Sector</span>
                  <span className={styles.highlightGlow}>
                    {selectedNode.properties.activeConnectionsCount} predios
                  </span>
                </div>
              )}
              {selectedNode.properties.estimatedPopulation !== undefined && (
                <div className={styles.statRow}>
                  <span>Población Estimada</span>
                  <span>
                    {selectedNode.properties.estimatedPopulation} hab.
                  </span>
                </div>
              )}
              {selectedNode.properties.endowmentLHabDay !== undefined && (
                <div className={styles.statRow}>
                  <span>Dotación</span>
                  <span>
                    {selectedNode.properties.endowmentLHabDay} l/hab/día
                  </span>
                </div>
              )}
              {selectedNode.properties.description && (
                <div className={styles.statRow}>
                  <span>Descripción</span>
                  <span className={styles.valueRight}>
                    {selectedNode.properties.description}
                  </span>
                </div>
              )}
            </>
          )}

          {(selectedNode.properties.nodeType === 'TRANSMISSION_LINK' ||
            selectedNode.properties.nodeType === 'PIPELINE') && (
              <>
                <div className={styles.statRow}>
                  <span>Nodo Origen</span>
                  <span className={styles.highlightGlow}>
                    {selectedNode.properties.source || 'N/A'}
                  </span>
                </div>

                <div className={styles.statRow}>
                  <span>Nodo Destino</span>
                  <span className={styles.highlightBlue}>
                    {selectedNode.properties.destination || 'N/A'}
                  </span>
                </div>
                {selectedNode.properties.pipelineMaterial && (
                  <div className={styles.statRow}>
                    <span>Material Tubería</span>
                    <span>{selectedNode.properties.pipelineMaterial}</span>
                  </div>
                )}
                {selectedNode.properties.pipelineDiameterMm && (
                  <div className={styles.statRow}>
                    <span>Diámetro Nominal</span>
                    <span>{selectedNode.properties.pipelineDiameterMm} mm</span>
                  </div>
                )}
                {selectedNode.properties.distanceInMeters && (
                  <div className={styles.statRow}>
                    <span>Longitud Conducción</span>
                    <span>
                      {Math.round(selectedNode.properties.distanceInMeters)} m
                    </span>
                  </div>
                )}
              </>
            )}

          {(NodeClassifier.isTank(selectedNode) ||
            NodeClassifier.isPlant(selectedNode)) && (
              <>
                <div className={styles.statRow}>
                  <span>Acometidas Abastecidas</span>
                  <span className={styles.highlightGlow}>
                    {relatedConnectionsCount} predios
                  </span>
                </div>
                <Button
                  className={styles.actionBtn}
                  variant="outline"
                  size="sm"
                  leftIcon={<Home size={15} />}
                  onClick={onOpenConnectionsModal}
                  disabled={relatedConnectionsCount === 0}
                >
                  Ver Acometidas del Sector ({relatedConnectionsCount})
                </Button>
              </>
            )}

          {selectedNode.properties.nodeType === 'CONNECTION' && (
            <>
              <div className={styles.sectionDivider} />
              {loadingConnection ? (
                <div className={styles.mutedNote}>
                  Cargando datos del cliente...
                </div>
              ) : errorConnection ? (
                <div className={styles.errorNote}>{errorConnection}</div>
              ) : connectionDetails ? (
                <>
                  <div className={styles.statRow}>
                    <span>Titular</span>
                    <span className={styles.valueStrong}>
                      {connectionDetails.person
                        ? `${connectionDetails.person.firstName} ${connectionDetails.person.lastName}`
                        : connectionDetails.company
                          ? connectionDetails.company.businessName
                          : 'N/A'}
                    </span>
                  </div>
                  <div className={styles.statRow}>
                    <span>Estado</span>
                    <span
                      className={
                        connectionDetails.connectionStatus === 'ACTIVO'
                          ? styles.statusOk
                          : ''
                      }
                    >
                      {connectionDetails.connectionStatus}
                    </span>
                  </div>
                  <div className={styles.statRow}>
                    <span>Tarifa</span>
                    <span>
                      {connectionDetails.connectionRateName || 'N/A'}
                    </span>
                  </div>
                  {connectionDetails.connectionMeterNumber && (
                    <div className={styles.statRow}>
                      <span>Medidor</span>
                      <span className={styles.valueMonospace}>
                        {connectionDetails.connectionMeterNumber}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <div className={styles.mutedNote}>
                  No se encontraron datos para esta clave.
                </div>
              )}
            </>
          )}

          {scadaInfo && (
            <div className={styles.tankFillWidget}>
              {scadaInfo.levelTelemetry?.percentage !== undefined && (
                <div className={styles.tankContainer}>
                  <div
                    className={styles.tankFill}
                    style={{
                      height: `${scadaInfo.levelTelemetry.percentage}%`
                    }}
                  />
                </div>
              )}
              <div className={styles.tankDetails}>
                {scadaInfo.levelTelemetry && (
                  <div>
                    <div className={styles.tankValue}>
                      {scadaInfo.levelTelemetry.percentage}%
                    </div>
                    <div className={styles.tankLabel}>Nivel de Llenado</div>
                  </div>
                )}
                {scadaInfo.flowTelemetry && (
                  <div>
                    <div
                      className={`${styles.tankValue} ${styles.tankValueBlue}`}
                    >
                      {scadaInfo.flowTelemetry.value}{' '}
                      {scadaInfo.flowTelemetry.unit}
                    </div>
                    <div className={styles.tankLabel}>Caudal Salida</div>
                  </div>
                )}
                {scadaInfo.pressureTelemetry && (
                  <div>
                    <div
                      className={`${styles.tankValue} ${styles.tankValuePurple}`}
                    >
                      {scadaInfo.pressureTelemetry.value}{' '}
                      {scadaInfo.pressureTelemetry.unit}
                    </div>
                    <div className={styles.tankLabel}>Presión Media</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {analyticsTankCode &&
            (onOpenMonthlySummaryModal || onOpenConnectionsDetailModal) && (
              <>
                <div className={styles.sectionDivider} />
                <div className={styles.statRow}>
                  <span>Analítica Histórica</span>
                  <span className={styles.valueMonospace}>
                    {analyticsTankCode}
                  </span>
                </div>
                <div className={styles.statRow}>
                  {onOpenMonthlySummaryModal && (
                    <Tooltip content="Resumen Mensual" position="top" followCursor={false}
                      themeColor='success'
                    >
                      <Button
                        className={styles.actionBtn}
                        variant="outline"
                        color="teal"
                        size="sm"
                        leftIcon={<BarChart3 size={15} />}
                        onClick={onOpenMonthlySummaryModal}
                      >
                        {truncateText('Resumen Mensual', 10)}
                      </Button>
                    </Tooltip>
                  )}
                  {onOpenConnectionsDetailModal && (
                    <Tooltip content="Detalle y Mora por Acometida" position="top" followCursor={false}
                      themeColor='indigo'
                    >
                      <Button
                        className={styles.actionBtn}
                        variant="outline"
                        color="indigo"
                        size="sm"
                        leftIcon={<FileSpreadsheet size={15} />}
                        onClick={onOpenConnectionsDetailModal}
                      >
                        {truncateText('Detalle y Mora por Acometida', 10)}
                      </Button>
                    </Tooltip>
                  )}
                </div>
              </>
            )}

          <Button
            className={styles.actionBtn}
            onClick={onClearSelection}
            variant="dashed"
            size="sm"
          >
            Cerrar
          </Button>
        </>
      ) : (
        <p className={styles.emptySelectionText}>
          Haz clic en un nodo o enlace en el mapa para ver sus detalles de
          telemetría.
        </p>
      )}
    </CollapsibleOverlayPanel>
  );
};
