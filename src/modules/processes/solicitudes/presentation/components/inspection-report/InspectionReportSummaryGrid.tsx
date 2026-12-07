import React from 'react';
import type { InspectionReportResponse } from '../../../domain/dto/WorkOrderReportResponse';
import {
  normalizeReportServiceType,
  REPORT_SERVICE_TYPE_LABELS,
  ROAD_SURFACE_TYPE_LABELS,
  SEWER_COLLECTOR_MATERIAL_LABELS,
  SEWER_SYSTEM_TYPE_LABELS,
  WATER_MAIN_MATERIAL_LABELS
} from '../../../domain/enums/ReportServiceEnums';

interface InspectionReportSummaryGridProps {
  readonly report: InspectionReportResponse;
}

export const InspectionReportSummaryGrid: React.FC<
  InspectionReportSummaryGridProps
> = ({ report }) => {
  const serviceType =
    report.serviceType ??
    normalizeReportServiceType(report.request?.connectionType) ??
    'AGUA_POTABLE';

  const water = report.waterDetail ?? null;
  const sewer = report.sewerDetail ?? null;
  const waterDiameter = water?.connectionDiameter ?? report.connectionDiameter;

  return (
    <div className="approve-modal__report-grid">
      <div>
        <strong className="approve-modal__report-label">
          RESULTADO TÉCNICO
        </strong>
        <span
          className={
            report.result === 'FACTIBLE'
              ? 'approve-modal__report-value--success'
              : 'approve-modal__report-value--error'
          }
        >
          {report.result}
        </span>
      </div>

      <div>
        <strong className="approve-modal__report-label">
          TIPO DE SERVICIO
        </strong>
        <span className="approve-modal__report-value">
          {REPORT_SERVICE_TYPE_LABELS[serviceType]}
        </span>
      </div>

      {report.roadSurfaceType && (
        <div>
          <strong className="approve-modal__report-label">
            TIPO DE CALZADA
          </strong>
          <span className="approve-modal__report-value">
            {ROAD_SURFACE_TYPE_LABELS[report.roadSurfaceType]}
          </span>
        </div>
      )}

      {report.requiresStreetCrossing !== undefined && (
        <div>
          <strong className="approve-modal__report-label">
            CRUCE DE CALLE
          </strong>
          <span className="approve-modal__report-value">
            {report.requiresStreetCrossing ? 'Sí requiere' : 'No requiere'}
          </span>
        </div>
      )}

      {report.networkDistanceMeters != null && (
        <div>
          <strong className="approve-modal__report-label">
            DISTANCIA A LA RED
          </strong>
          <span className="approve-modal__report-value">
            {report.networkDistanceMeters} m
          </span>
        </div>
      )}

      {/* Detalle Agua Potable */}
      {serviceType === 'AGUA_POTABLE' && waterDiameter && (
        <div>
          <strong className="approve-modal__report-label">
            DIÁMETRO ACOMETIDA
          </strong>
          <span className="approve-modal__report-value">{waterDiameter}</span>
        </div>
      )}

      {water?.waterMainMaterial && (
        <div>
          <strong className="approve-modal__report-label">
            MATERIAL RED MATRIZ
          </strong>
          <span className="approve-modal__report-value">
            {WATER_MAIN_MATERIAL_LABELS[water.waterMainMaterial]}
          </span>
        </div>
      )}

      {water?.estimatedPressurePsi != null && (
        <div>
          <strong className="approve-modal__report-label">
            PRESIÓN ESTIMADA
          </strong>
          <span className="approve-modal__report-value">
            {water.estimatedPressurePsi} PSI
          </span>
        </div>
      )}

      {/* Detalle Alcantarillado */}
      {sewer && (
        <>
          <div>
            <strong className="approve-modal__report-label">
              TIPO DE SISTEMA
            </strong>
            <span className="approve-modal__report-value">
              {SEWER_SYSTEM_TYPE_LABELS[sewer.systemType]}
            </span>
          </div>

          <div>
            <strong className="approve-modal__report-label">
              DIÁMETRO TUBERÍA
            </strong>
            <span className="approve-modal__report-value">
              {sewer.pipeDiameter}
            </span>
          </div>

          <div>
            <strong className="approve-modal__report-label">
              PROFUNDIDAD COLECTOR
            </strong>
            <span className="approve-modal__report-value">
              {sewer.collectorDepthMeters} m
            </span>
          </div>

          <div>
            <strong className="approve-modal__report-label">
              DESCARGA POR GRAVEDAD
            </strong>
            <span className="approve-modal__report-value">
              {sewer.gravityDischarge ? 'Sí' : 'No'}
            </span>
          </div>

          <div>
            <strong className="approve-modal__report-label">
              CAJA DE REVISIÓN
            </strong>
            <span className="approve-modal__report-value">
              {sewer.requiresInspectionBox ? 'Sí requiere' : 'No requiere'}
            </span>
          </div>

          {sewer.collectorMainMaterial && (
            <div>
              <strong className="approve-modal__report-label">
                MATERIAL COLECTOR MATRIZ
              </strong>
              <span className="approve-modal__report-value">
                {SEWER_COLLECTOR_MATERIAL_LABELS[sewer.collectorMainMaterial]}
              </span>
            </div>
          )}
        </>
      )}

      {report.terrainConditions && (
        <div>
          <strong className="approve-modal__report-label">
            TIPO DE TERRENO
          </strong>
          <span className="approve-modal__report-value">
            {report.terrainConditions}
          </span>
        </div>
      )}

      {report.totalCost != null && (
        <div>
          <strong className="approve-modal__report-label">
            COSTO ESTIMADO (OBRA)
          </strong>
          <span className="approve-modal__report-value">
            ${Number(report.totalCost).toFixed(2)}
          </span>
        </div>
      )}
    </div>
  );
};
