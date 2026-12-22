/**
 * DOMAIN MAPPER (SRP) — TechnicalFeasibilitySheetMapper
 *
 * Pure mapping from `InspectionReportResponse` + `RequestDetailByClientResponse`
 * into an editable `TechnicalFeasibilitySheetPayload` ready to render into the
 * institutional EPAA-SERV PDF for the 4 departmental signatures.
 *
 * Strict TypeScript: zero `any`.
 */

import type { InspectionReportResponse } from '../dto/WorkOrderReportResponse';
import type { RequestDetailByClientResponse } from '../models/Solicitud';
import {
  DEFAULT_INSTITUTIONAL_SIGNATURES,
  type InstitutionalSignatureSlot,
  type TechnicalFeasibilitySheetPayload
} from '../models/TechnicalFeasibilitySheet';
import {
  normalizeReportServiceType,
  ROAD_SURFACE_TYPE_LABELS,
  SEWER_SYSTEM_TYPE_LABELS,
  WATER_MAIN_MATERIAL_LABELS
} from '../enums/ReportServiceEnums';

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toFiniteNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function extractMainStreetFromAddress(address: string | null | undefined): string {
  if (!address) return '';
  const beforeSector = address.split(/,\s*Sector:/i)[0]?.trim() ?? address.trim();
  const mainPart = beforeSector.split(/\s+y\s+/i)[0]?.trim() ?? beforeSector;
  return mainPart;
}

function extractApplicantDisplayName(
  solicitud: RequestDetailByClientResponse,
  report?: InspectionReportResponse | null
): string {
  if (report?.request?.client?.fullName?.trim()) {
    return report.request.client.fullName.trim();
  }
  if (solicitud.tipoPersona === 'JURIDICA') {
    return solicitud.company?.businessName?.trim() || solicitud.clienteId;
  }
  if (solicitud.person) {
    return `${solicitud.person.firstName} ${solicitud.person.lastName}`.trim();
  }
  return solicitud.clienteId;
}

function buildDefaultObservations(
  solicitud: RequestDetailByClientResponse,
  report?: InspectionReportResponse | null
): string {
  const parts: string[] = [];

  const result = report?.result || solicitud.resultadoInforme || '';
  if (result) {
    parts.push(`Dictamen Técnico: ${result}.`);
  }

  if (report?.roadSurfaceType) {
    const surfaceLabel =
      ROAD_SURFACE_TYPE_LABELS[report.roadSurfaceType] ?? report.roadSurfaceType;
    const crossingText = report.requiresStreetCrossing
      ? 'Requiere cruce de calle'
      : 'No requiere cruce de calle';
    parts.push(`Calzada: ${surfaceLabel} (${crossingText}).`);
  }

  if (report?.sewerDetail) {
    const systemLabel =
      SEWER_SYSTEM_TYPE_LABELS[report.sewerDetail.systemType] ??
      report.sewerDetail.systemType;
    parts.push(
      `Sistema alcantarillado: ${systemLabel}, descarga por gravedad: ${
        report.sewerDetail.gravityDischarge ? 'Sí' : 'No'
      }, caja de revisión: ${
        report.sewerDetail.requiresInspectionBox ? 'Sí' : 'No'
      }.`
    );
  }

  if (report?.terrainConditions?.trim()) {
    parts.push(`Condiciones del terreno: ${report.terrainConditions.trim()}.`);
  }

  if (report?.observations?.trim()) {
    parts.push(report.observations.trim());
  }

  if (report?.rejectionReason?.trim() || solicitud.motivoRechazo?.trim()) {
    parts.push(
      `Motivo de rechazo: ${(report?.rejectionReason ?? solicitud.motivoRechazo ?? '').trim()}.`
    );
  }

  return parts.join(' ');
}

export function mapInspectionToTechnicalFeasibilityPayload(
  solicitud: RequestDetailByClientResponse,
  report?: InspectionReportResponse | null
): TechnicalFeasibilitySheetPayload {
  const normalizedConnType = (
    report?.request?.connectionType ??
    solicitud.tipoAcometida ??
    ''
  ).toUpperCase();

  const resolvedServiceType =
    report?.serviceType ??
    normalizeReportServiceType(normalizedConnType) ??
    'AGUA_POTABLE';

  const isWaterEnabled =
    normalizedConnType === 'AMBAS' ||
    resolvedServiceType === 'AGUA_POTABLE' ||
    Boolean(report?.waterDetail);

  const isSewerEnabled =
    normalizedConnType === 'AMBAS' ||
    resolvedServiceType === 'ALCANTARILLADO' ||
    Boolean(report?.sewerDetail);

  const materialsCost = toFiniteNumber(
    report?.materialsCost ?? solicitud.costoMateriales
  );
  const laborCost = toFiniteNumber(
    report?.laborCost ?? solicitud.costoManoObra
  );
  const rawTotalCost = toFiniteNumber(report?.totalCost ?? solicitud.costoTotal);
  const constructionBase =
    rawTotalCost ??
    (materialsCost !== null || laborCost !== null
      ? round2((materialsCost ?? 0) + (laborCost ?? 0))
      : null);

  const mainStreet = extractMainStreetFromAddress(
    report?.request?.address ?? solicitud.direccion
  );
  const networkDistance = toFiniteNumber(report?.networkDistanceMeters);

  // Water section
  const waterBudget = isWaterEnabled ? constructionBase : null;
  const waterSupervision = isWaterEnabled ? 0 : null;
  const waterTotal =
    isWaterEnabled && waterBudget !== null
      ? round2(waterBudget + (waterSupervision ?? 0))
      : null;

  const waterMaterialLabel = report?.waterDetail?.waterMainMaterial
    ? WATER_MAIN_MATERIAL_LABELS[report.waterDetail.waterMainMaterial]
    : '';

  // Sewer section (2% technical direction & supervision fee per official form)
  const sewerBudget = isSewerEnabled ? constructionBase : null;
  const sewerSupervision2Pct =
    isSewerEnabled && sewerBudget !== null ? round2(sewerBudget * 0.02) : null;
  const sewerTotal =
    isSewerEnabled && sewerBudget !== null
      ? round2(sewerBudget + (sewerSupervision2Pct ?? 0))
      : null;

  const responsibleWorkerName =
    report?.workOrder?.workers?.find((w) => w.isResponsible)?.fullName ??
    report?.workOrder?.workers?.[0]?.fullName ??
    '';

  const signatures: InstitutionalSignatureSlot[] =
    DEFAULT_INSTITUTIONAL_SIGNATURES.map((slot) => {
      if (slot.key === 'DPT_AGUA_POTABLE' && isWaterEnabled && responsibleWorkerName) {
        return { ...slot, signerName: responsibleWorkerName };
      }
      if (slot.key === 'DPT_ALCANTARILLADO' && isSewerEnabled && responsibleWorkerName) {
        return { ...slot, signerName: responsibleWorkerName };
      }
      if (slot.key === 'DIRECTOR_TECNICO' && report?.approver?.fullName) {
        return { ...slot, signerName: report.approver.fullName };
      }
      return { ...slot };
    });

  const rawClave = (report?.request?.cadastralCode ?? solicitud.claveCatastral ?? '').trim();
  const cadastralKey =
    rawClave && rawClave.toLowerCase() !== 'null' ? rawClave : '';

  const issueDate = report?.createdAt ? new Date(report.createdAt) : new Date();
  const safeIssueDate = Number.isNaN(issueDate.getTime())
    ? new Date()
    : issueDate;

  const logoUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/epaa.png`
      : '/epaa.png';

  const solicitudNumero =
    report?.request?.requestNumber || solicitud.solicitudNumero || '';

  return {
    solicitudNumero,
    formSequentialNumber: solicitudNumero,
    issueDate: safeIssueDate,
    applicantName: extractApplicantDisplayName(solicitud, report),
    applicantId:
      report?.request?.client?.identification || solicitud.clienteId || '',
    cadastralKey,
    inspectionResult: report?.result || solicitud.resultadoInforme || 'FACTIBLE',
    water: {
      enabled: isWaterEnabled,
      constructionBudgetChecked: isWaterEnabled && waterBudget !== null,
      constructionBudgetCost: waterBudget,
      supervisionCostChecked:
        isWaterEnabled && waterSupervision !== null && waterSupervision > 0,
      supervisionCost: waterSupervision,
      waterTotalChecked: isWaterEnabled && waterTotal !== null,
      waterTotalCost: waterTotal,
      additionalReportsNote: 'Se anexa Presupuestos y costos',
      averagePressurePsi: toFiniteNumber(
        report?.waterDetail?.estimatedPressurePsi
      ),
      existingPipeDiameterMm:
        report?.waterDetail?.connectionDiameter ??
        report?.connectionDiameter ??
        '',
      mainNetworkDistanceMeters: isWaterEnabled ? networkDistance : null,
      mainNetworkMaterial: waterMaterialLabel,
      mainNetworkStreet: isWaterEnabled ? mainStreet : ''
    },
    sewer: {
      enabled: isSewerEnabled,
      constructionBudgetChecked: isSewerEnabled && sewerBudget !== null,
      constructionBudgetCost: sewerBudget,
      technicalSupervision2PercentChecked:
        isSewerEnabled && sewerSupervision2Pct !== null,
      technicalSupervision2PercentCost: sewerSupervision2Pct,
      sewerTotalChecked: isSewerEnabled && sewerTotal !== null,
      sewerTotalCost: sewerTotal,
      additionalReportsNote: 'Se anexa Presupuestos y costos',
      additionalReportsExtra: '',
      existingManholeHeightMeters: toFiniteNumber(
        report?.sewerDetail?.collectorDepthMeters
      ),
      existingPipeDiameterMm: report?.sewerDetail?.pipeDiameter ?? '',
      mainNetworkDistanceMeters: isSewerEnabled ? networkDistance : null,
      mainNetworkStreet: isSewerEnabled ? mainStreet : ''
    },
    observations: buildDefaultObservations(solicitud, report),
    signatures,
    logoUrl
  };
}
