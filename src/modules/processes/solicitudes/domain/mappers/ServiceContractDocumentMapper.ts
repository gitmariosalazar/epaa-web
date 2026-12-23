/**
 * DOMAIN MAPPER (SRP) — ServiceContractDocumentMapper
 *
 * Pure functions to derive initial editable contract PDF data from a solicitud
 * (`RequestDetailByClientResponse`) and its inspection report (`InspectionReportResponse`),
 * and build the final `ServiceContractDocumentPayload` for any registered contract template.
 *
 * Strict TypeScript: zero `any`.
 */

import type { InspectionReportResponse } from '../dto/WorkOrderReportResponse';
import type { RequestDetailByClientResponse } from '../models/Solicitud';
import type {
  ContractFinancialBreakdown,
  ContractModality,
  ServiceContractDocumentPayload,
  ServiceContractType,
  WaterConnectionDiameterOption
} from '../models/ServiceContractDocument';
import {
  DEFAULT_EPAA_DELEGATE_NAME,
  DEFAULT_EPAA_LEGAL_REPRESENTATIVE
} from '../models/ServiceContractDocument';
import { ROAD_SURFACE_TYPE_LABELS } from '../enums/ReportServiceEnums';

export interface ContractDocumentFormOverrides {
  readonly contractNumber: string;
  readonly modality: ContractModality;
  readonly materialCost: number;
  readonly laborCost: number;
  readonly connectionFee: number;
  readonly ivaAmount: number;
  readonly commercializationFee: number;
  readonly tariffName: string;
  readonly accountNumber: string;
  readonly parish: string;
  readonly sector: string;
  readonly street: string;
  readonly reference: string;
  readonly roadSurfaceNote: string;
  readonly waterDiameter: WaterConnectionDiameterOption;
  readonly sewerDimension: string;
  readonly familyLoads: string;
  readonly legalRepresentative: string;
  readonly delegateName: string;
}

export interface ContractDocumentContextDefaults {
  readonly recommendedContractTypes: readonly ServiceContractType[];
  readonly parish: string;
  readonly sector: string;
  readonly street: string;
  readonly reference: string;
  readonly accountNumber: string;
  readonly roadSurfaceNote: string;
  readonly waterDiameter: WaterConnectionDiameterOption;
  readonly sewerDimension: string;
  readonly legalRepresentative: string;
  readonly delegateName: string;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function readAdditionalString(
  datosAdicionales: Record<string, unknown> | undefined | null,
  keys: readonly string[]
): string {
  if (!datosAdicionales || typeof datosAdicionales !== 'object') return '';
  for (const key of keys) {
    const val = datosAdicionales[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return '';
}

function normalizeWaterDiameter(
  raw: string | null | undefined
): WaterConnectionDiameterOption {
  const normalized = (raw ?? '').replace(/\s+/g, '').toLowerCase();
  if (normalized.includes('3/4') || normalized.includes('¾') || normalized.includes('25')) {
    return '3/4"';
  }
  if (
    normalized === '1"' ||
    normalized === '1' ||
    normalized.includes('1pulg') ||
    normalized.includes('32mm')
  ) {
    return '1"';
  }
  return '1/2"';
}

function extractApplicantName(
  solicitud?: RequestDetailByClientResponse | null,
  report?: InspectionReportResponse | null
): string {
  if (report?.request?.client?.fullName?.trim()) {
    return report.request.client.fullName.trim().toUpperCase();
  }
  if (!solicitud) return '';
  if (solicitud.tipoPersona === 'JURIDICA') {
    return (
      solicitud.company?.businessName?.trim() ||
      solicitud.company?.commercialName?.trim() ||
      solicitud.clienteId ||
      ''
    ).toUpperCase();
  }
  if (solicitud.person) {
    return `${solicitud.person.firstName} ${solicitud.person.lastName}`
      .trim()
      .toUpperCase();
  }
  return (solicitud.clienteId || '').toUpperCase();
}

function extractApplicantIdentification(
  solicitud?: RequestDetailByClientResponse | null,
  report?: InspectionReportResponse | null
): string {
  if (report?.request?.client?.identification?.trim()) {
    return report.request.client.identification.trim();
  }
  if (!solicitud) return '';
  if (solicitud.tipoPersona === 'JURIDICA') {
    return solicitud.company?.ruc?.trim() || solicitud.clienteId || '';
  }
  return solicitud.person?.personId?.trim() || solicitud.clienteId || '';
}

function extractApplicantPhone(
  solicitud?: RequestDetailByClientResponse | null,
  report?: InspectionReportResponse | null
): string {
  if (report?.request?.client?.phone?.trim()) {
    return report.request.client.phone.trim();
  }
  if (!solicitud) return '';
  const phones =
    solicitud.tipoPersona === 'JURIDICA'
      ? solicitud.company?.phones
      : solicitud.person?.phones;
  const firstPhone = phones?.find((p) => p.numero?.trim())?.numero?.trim();
  if (firstPhone) return firstPhone;

  const extra = solicitud.datosAdicionales as Record<string, unknown> | undefined;
  return readAdditionalString(extra, [
    'telefono',
    'celular',
    'telefono_domicilio',
    'phone'
  ]);
}

function parseAddressSegments(address: string | null | undefined): {
  street: string;
  sector: string;
} {
  const clean = (address ?? '').trim();
  if (!clean) return { street: '', sector: '' };

  const sectorMatch = clean.match(/sector:\s*([^,]+)/i);
  const sector = sectorMatch?.[1]?.trim() ?? '';
  const street = clean.split(/,\s*sector:/i)[0]?.trim() ?? clean;
  return { street, sector };
}

/**
 * Determines which official contract templates apply automatically for a solicitud's
 * connection type (`AGUA_POTABLE`, `ALCANTARILLADO`, `AMBAS`, etc.).
 */
export function resolveRecommendedContractTypes(
  connectionType?: string | null,
  report?: InspectionReportResponse | null
): readonly ServiceContractType[] {
  const normalized = (
    report?.request?.connectionType ??
    connectionType ??
    ''
  )
    .trim()
    .toUpperCase();

  if (
    normalized.includes('AMBA') ||
    normalized.includes('MIX') ||
    (Boolean(report?.waterDetail) && Boolean(report?.sewerDetail))
  ) {
    return ['AGUA_POTABLE', 'CANALIZACION'];
  }

  if (
    normalized.includes('ALCANTARILLADO') ||
    normalized.includes('CANALIZA') ||
    report?.serviceType === 'ALCANTARILLADO'
  ) {
    return ['CANALIZACION'];
  }

  return ['AGUA_POTABLE'];
}

export function extractContractDocumentDefaults(
  solicitud?: RequestDetailByClientResponse | null,
  report?: InspectionReportResponse | null,
  currentUserFullName?: string | null
): ContractDocumentContextDefaults {
  const extra = (solicitud?.datosAdicionales ?? null) as Record<
    string,
    unknown
  > | null;
  const parsedAddr = parseAddressSegments(
    report?.request?.address ?? solicitud?.direccion
  );

  const parish =
    readAdditionalString(extra, ['parroquia', 'parroquia_nombre', 'parish']) ||
    solicitud?.person?.parishId ||
    solicitud?.company?.parishId ||
    '';

  const sector =
    readAdditionalString(extra, ['barrio', 'sector', 'ciudadela']) ||
    parsedAddr.sector;

  const street =
    readAdditionalString(extra, ['calle_principal', 'direccion_principal']) ||
    parsedAddr.street;

  const secondaryStreet = readAdditionalString(extra, ['calle_secundaria']);
  const combinedStreet =
    secondaryStreet && !street.toLowerCase().includes(secondaryStreet.toLowerCase())
      ? `${street} y ${secondaryStreet}`.trim()
      : street;

  const reference = readAdditionalString(extra, [
    'referencia',
    'referencia_ubicacion'
  ]);

  const rawWaterDiameter =
    report?.waterDetail?.connectionDiameter ??
    report?.connectionDiameter ??
    readAdditionalString(extra, ['diametro_acometida', 'diametro_conexion', 'diametro']);

  const sewerDimension =
    report?.sewerDetail?.pipeDiameter?.trim() ||
    readAdditionalString(extra, [
      'diametro_tuberia',
      'dimension_alcantarillado',
      'diametro'
    ]) ||
    '160 mm';

  const roadSurfaceNote = report?.roadSurfaceType
    ? ROAD_SURFACE_TYPE_LABELS[report.roadSurfaceType] ?? report.roadSurfaceType
    : 'Tierra, empedrado, adoquín, cemento y asfalto';

  return {
    recommendedContractTypes: resolveRecommendedContractTypes(
      solicitud?.tipoAcometida,
      report
    ),
    parish,
    sector,
    street: combinedStreet,
    reference,
    accountNumber: solicitud?.numeroCuenta?.trim() ?? '',
    roadSurfaceNote,
    waterDiameter: normalizeWaterDiameter(rawWaterDiameter),
    sewerDimension,
    legalRepresentative: DEFAULT_EPAA_LEGAL_REPRESENTATIVE,
    delegateName: currentUserFullName?.trim() || DEFAULT_EPAA_DELEGATE_NAME
  };
}

export function buildContractFinancialBreakdown(input: {
  readonly connectionFee: number;
  readonly materialCost: number;
  readonly laborCost: number;
  readonly ivaAmount: number;
  readonly commercializationFee: number;
}): ContractFinancialBreakdown {
  const connectionFee = round2(Math.max(0, input.connectionFee || 0));
  const materialCost = round2(Math.max(0, input.materialCost || 0));
  const laborCost = round2(Math.max(0, input.laborCost || 0));
  const installationCost = round2(materialCost + laborCost);
  const subtotal = round2(connectionFee + installationCost);
  const ivaAmount = round2(Math.max(0, input.ivaAmount || 0));
  const commercializationFee = round2(
    Math.max(0, input.commercializationFee || 0)
  );
  const waterGrandTotal = round2(subtotal + ivaAmount + commercializationFee);
  const sewerGrandTotal = round2(
    connectionFee + installationCost + ivaAmount + commercializationFee
  );

  return {
    connectionFee,
    materialCost,
    laborCost,
    installationCost,
    subtotal,
    ivaAmount,
    commercializationFee,
    waterGrandTotal,
    sewerGrandTotal
  };
}

export function buildServiceContractDocumentPayload(
  contractType: ServiceContractType,
  solicitud: RequestDetailByClientResponse | null | undefined,
  report: InspectionReportResponse | null | undefined,
  solicitudNumero: string,
  overrides: ContractDocumentFormOverrides
): ServiceContractDocumentPayload {
  const logoUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/epaa.png`
      : '/epaa.png';

  const personType: 'NATURAL' | 'JURIDICA' =
    solicitud?.tipoPersona?.toUpperCase() === 'JURIDICA'
      ? 'JURIDICA'
      : 'NATURAL';

  const financial = buildContractFinancialBreakdown({
    connectionFee: overrides.connectionFee,
    materialCost: overrides.materialCost,
    laborCost: overrides.laborCost,
    ivaAmount: overrides.ivaAmount,
    commercializationFee: overrides.commercializationFee
  });

  const fullAddress =
    overrides.street.trim() ||
    report?.request?.address?.trim() ||
    solicitud?.direccion?.trim() ||
    '';

  return {
    contractType,
    contractNumber:
      overrides.contractNumber.trim() || solicitudNumero || 'BORRADOR',
    solicitudNumero: solicitudNumero || solicitud?.solicitudNumero || '',
    modality: overrides.modality,
    issueDate: new Date(),
    legalRepresentative:
      overrides.legalRepresentative.trim() || DEFAULT_EPAA_LEGAL_REPRESENTATIVE,
    delegateName:
      overrides.delegateName.trim() || DEFAULT_EPAA_DELEGATE_NAME,
    applicant: {
      personType,
      fullName: extractApplicantName(solicitud, report),
      identification: extractApplicantIdentification(solicitud, report),
      phone: extractApplicantPhone(solicitud, report),
      familyLoads: overrides.familyLoads.trim() || '0.00'
    },
    location: {
      address: fullAddress,
      parish: overrides.parish.trim(),
      sector: overrides.sector.trim(),
      street: overrides.street.trim() || fullAddress,
      reference: overrides.reference.trim(),
      accountNumber: overrides.accountNumber.trim(),
      tariffName: overrides.tariffName.trim(),
      roadSurfaceNote: overrides.roadSurfaceNote.trim()
    },
    technical: {
      waterDiameter: overrides.waterDiameter,
      sewerDimension: overrides.sewerDimension.trim()
    },
    financial,
    logoUrl
  };
}
