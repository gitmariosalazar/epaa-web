import React from 'react';
import type { InstallationReportResponse } from '../../../domain/dto/WorkOrderReportResponse';
import {
  BOX_COVER_MATERIAL_LABELS,
  JUNCTION_TYPE_LABELS,
  METER_LOCATION_LABELS,
  normalizeReportServiceType,
  PIPE_MATERIAL_LABELS,
  REPORT_SERVICE_TYPE_LABELS,
  ROAD_SURFACE_TYPE_LABELS,
  SEWER_SYSTEM_TYPE_LABELS
} from '../../../domain/enums/ReportServiceEnums';

interface InstallationReportSummaryGridProps {
  readonly report: InstallationReportResponse;
}

export const InstallationReportSummaryGrid: React.FC<
  InstallationReportSummaryGridProps
> = ({ report }) => {
  const serviceType =
    report.serviceType ??
    normalizeReportServiceType(report.request?.connectionType) ??
    'AGUA_POTABLE';

  const water = report.waterDetail ?? null;
  const sewer = report.sewerDetail ?? null;

  const meterNumber = water?.meterNumber ?? report.meterNumber;
  const initialReading = water?.initialReading ?? report.initialReading;
  const securitySeal = water?.securitySeal ?? report.securitySeal;
  const waterDiameter = water?.connectionDiameter ?? report.connectionDiameter;

  const isSuccessResult =
    report.result === 'FINALIZADA' ||
    report.result === 'COMPLETADO' ||
    report.result === 'EXITOSO';

  return (
    <div className="approve-modal__report-grid">
      <div>
        <strong className="approve-modal__report-label">
          ESTADO DE INSTALACIÓN
        </strong>
        <span
          className={
            isSuccessResult
              ? 'approve-modal__report-value--success'
              : 'approve-modal__report-value--info'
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

      {report.installationDate && (
        <div>
          <strong className="approve-modal__report-label">
            FECHA DE EJECUCIÓN
          </strong>
          <span className="approve-modal__report-value">
            {new Date(report.installationDate).toLocaleDateString()}
          </span>
        </div>
      )}

      {/* Detalle Agua Potable */}
      {serviceType === 'AGUA_POTABLE' && (
        <>
          {meterNumber && (
            <div>
              <strong className="approve-modal__report-label">
                N° DE MEDIDOR INSTALADO
              </strong>
              <span className="approve-modal__report-value">{meterNumber}</span>
            </div>
          )}

          {(water?.meterBrand || water?.meterModel) && (
            <div>
              <strong className="approve-modal__report-label">
                MARCA / MODELO
              </strong>
              <span className="approve-modal__report-value">
                {[water.meterBrand, water.meterModel]
                  .filter(Boolean)
                  .join(' / ')}
              </span>
            </div>
          )}

          {initialReading != null && (
            <div>
              <strong className="approve-modal__report-label">
                LECTURA INICIAL
              </strong>
              <span className="approve-modal__report-value">
                {initialReading} m³
              </span>
            </div>
          )}

          {securitySeal && (
            <div>
              <strong className="approve-modal__report-label">
                SELLO DE SEGURIDAD
              </strong>
              <span className="approve-modal__report-value">
                {securitySeal}
              </span>
            </div>
          )}

          {waterDiameter && (
            <div>
              <strong className="approve-modal__report-label">
                DIÁMETRO ACOMETIDA
              </strong>
              <span className="approve-modal__report-value">
                {waterDiameter}
              </span>
            </div>
          )}

          {water?.networkPressurePsi != null && (
            <div>
              <strong className="approve-modal__report-label">
                PRESIÓN DE RED
              </strong>
              <span className="approve-modal__report-value">
                {water.networkPressurePsi} PSI
              </span>
            </div>
          )}

          {water?.meterLocation && (
            <div>
              <strong className="approve-modal__report-label">
                UBICACIÓN DEL MEDIDOR
              </strong>
              <span className="approve-modal__report-value">
                {METER_LOCATION_LABELS[water.meterLocation]}
              </span>
            </div>
          )}
        </>
      )}

      {/* Detalle Alcantarillado */}
      {serviceType === 'ALCANTARILLADO' && sewer && (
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
              MATERIAL TUBERÍA
            </strong>
            <span className="approve-modal__report-value">
              {PIPE_MATERIAL_LABELS[sewer.pipeMaterial]}
            </span>
          </div>

          <div>
            <strong className="approve-modal__report-label">
              LONGITUD ACOMETIDA
            </strong>
            <span className="approve-modal__report-value">
              {sewer.connectionLengthMeters} m
            </span>
          </div>

          {sewer.junctionDepthMeters != null && (
            <div>
              <strong className="approve-modal__report-label">
                PROFUNDIDAD EMPALME
              </strong>
              <span className="approve-modal__report-value">
                {sewer.junctionDepthMeters} m
              </span>
            </div>
          )}

          {sewer.junctionType && (
            <div>
              <strong className="approve-modal__report-label">
                TIPO DE EMPALME
              </strong>
              <span className="approve-modal__report-value">
                {JUNCTION_TYPE_LABELS[sewer.junctionType]}
              </span>
            </div>
          )}

          <div>
            <strong className="approve-modal__report-label">
              CAJA DE REVISIÓN
            </strong>
            <span className="approve-modal__report-value">
              {sewer.hasInspectionBox
                ? sewer.inspectionBoxDimension
                  ? `Sí (${sewer.inspectionBoxDimension})`
                  : 'Sí'
                : 'No'}
            </span>
          </div>

          {sewer.boxCoverMaterial && (
            <div>
              <strong className="approve-modal__report-label">
                MATERIAL TAPA CAJA
              </strong>
              <span className="approve-modal__report-value">
                {BOX_COVER_MATERIAL_LABELS[sewer.boxCoverMaterial]}
              </span>
            </div>
          )}

          <div>
            <strong className="approve-modal__report-label">
              CALZADA INTERVENIDA
            </strong>
            <span className="approve-modal__report-value">
              {ROAD_SURFACE_TYPE_LABELS[sewer.intervenedSurfaceType]}
            </span>
          </div>

          <div>
            <strong className="approve-modal__report-label">
              REQUIERE REPOSICIÓN
            </strong>
            <span className="approve-modal__report-value">
              {sewer.requiresSurfaceRestoration ? 'Sí' : 'No'}
            </span>
          </div>
        </>
      )}

      {report.finalConditions && (
        <div style={{ gridColumn: '1 / -1' }}>
          <strong className="approve-modal__report-label">
            CONDICIONES FINALES
          </strong>
          <span className="approve-modal__report-value">
            {report.finalConditions}
          </span>
        </div>
      )}
    </div>
  );
};
