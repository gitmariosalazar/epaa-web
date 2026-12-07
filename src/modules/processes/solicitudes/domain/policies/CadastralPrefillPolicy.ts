import type { InstallationReportResponse } from '../dto/WorkOrderReportResponse';
import type { RequestDetailByClientResponse } from '../models/Solicitud';
import { extractSolicitudConnectionDiameter } from './SolicitudConnectionDiameterPolicy';

export type CadastralServiceType = 'AGUA_POTABLE' | 'ALCANTARILLADO' | 'MIXTO';

export const CADASTRAL_SERVICE_TYPE_LABELS: Readonly<
  Record<CadastralServiceType, string>
> = Object.freeze({
  AGUA_POTABLE: 'Agua Potable',
  ALCANTARILLADO: 'Alcantarillado',
  MIXTO: 'Mixto (Agua + Alcantarillado)'
});

export interface CadastralPrefillSources {
  readonly solicitud?: RequestDetailByClientResponse | null;
  readonly installationReport?: InstallationReportResponse | null;
  readonly defaultCadastralKey?: string;
  readonly defaultAddress?: string;
}

export interface ResolvedCadastralPrefill {
  readonly cadastralKey: string;
  readonly exactAddress: string;
  readonly serviceType: CadastralServiceType;
  readonly connectionDiameter: string;
  readonly meterNumber: string;
  readonly accountNumber: string;
  readonly longitude: string;
  readonly latitude: string;
  readonly installationDate: string;
  readonly isCadastralKeyFromSolicitud: boolean;
  readonly isAddressFromSolicitud: boolean;
  readonly isServiceTypeFromSolicitud: boolean;
  readonly isDiameterFromSolicitud: boolean;
  readonly isDiameterLocked: boolean;
}

const INVALID_TEXT_VALUES = new Set(['null', 'undefined', 'n/a', 'sin asignar']);

export const sanitizeCadastralText = (value?: string | null): string => {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed || INVALID_TEXT_VALUES.has(trimmed.toLowerCase())) {
    return '';
  }
  return trimmed;
};

export const normalizeCadastralServiceType = (
  value?: string | null
): CadastralServiceType | null => {
  const cleaned = sanitizeCadastralText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s-]+/g, '_')
    .toUpperCase();

  if (cleaned === 'AGUA_POTABLE') return 'AGUA_POTABLE';
  if (cleaned === 'ALCANTARILLADO') return 'ALCANTARILLADO';
  if (cleaned === 'MIXTO') return 'MIXTO';
  return null;
};

export const parseSolicitudCoordinates = (
  raw?: string | null
): { readonly latitude: string; readonly longitude: string } | null => {
  const cleaned = sanitizeCadastralText(raw);
  if (!cleaned) return null;

  // WKT format: POINT(longitude latitude)
  const pointMatch = /^POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)$/i.exec(
    cleaned
  );
  if (pointMatch) {
    return {
      longitude: pointMatch[1],
      latitude: pointMatch[2]
    };
  }

  // JSON format: {"lat": ..., "lng": ...} or {"latitude": ..., "longitude": ...}
  if (cleaned.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(cleaned);
      if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>;
        const lat = record.latitude ?? record.lat;
        const lng = record.longitude ?? record.lng;
        if (
          (typeof lat === 'number' || typeof lat === 'string') &&
          (typeof lng === 'number' || typeof lng === 'string') &&
          Number.isFinite(Number(lat)) &&
          Number.isFinite(Number(lng))
        ) {
          return {
            latitude: String(lat),
            longitude: String(lng)
          };
        }
      }
    } catch {
      return null;
    }
  }

  // Comma-separated: "latitude, longitude"
  const commaMatch = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/.exec(
    cleaned
  );
  if (commaMatch) {
    return {
      latitude: commaMatch[1],
      longitude: commaMatch[2]
    };
  }

  return null;
};

/**
 * Pure domain policy (SRP) that derives initial cadastral registration values
 * from the solicitud detail (primary source for solicitud attributes) and
 * the installation report (primary source for field execution attributes).
 */
export const resolveCadastralPrefill = ({
  solicitud,
  installationReport,
  defaultCadastralKey,
  defaultAddress
}: CadastralPrefillSources): ResolvedCadastralPrefill => {
  const solicitudCadastralKey = sanitizeCadastralText(solicitud?.claveCatastral);
  const reportCadastralKey = sanitizeCadastralText(
    installationReport?.request?.cadastralCode
  );
  const propCadastralKey = sanitizeCadastralText(defaultCadastralKey);
  const cadastralKey =
    solicitudCadastralKey || reportCadastralKey || propCadastralKey;

  const solicitudAddress = sanitizeCadastralText(solicitud?.direccion);
  const reportAddress = sanitizeCadastralText(
    installationReport?.request?.address
  );
  const propAddress = sanitizeCadastralText(defaultAddress);
  const exactAddress = solicitudAddress || reportAddress || propAddress;

  const solicitudServiceType = normalizeCadastralServiceType(
    solicitud?.tipoAcometida
  );
  const reportServiceType = normalizeCadastralServiceType(
    installationReport?.serviceType ??
      installationReport?.request?.connectionType
  );
  const resolvedServiceType = solicitudServiceType ?? reportServiceType;

  const solicitudDiameter = extractSolicitudConnectionDiameter(solicitud);
  const reportDiameter = sanitizeCadastralText(
    installationReport?.waterDetail?.connectionDiameter ??
      installationReport?.sewerDetail?.pipeDiameter ??
      installationReport?.connectionDiameter
  );
  const connectionDiameter = solicitudDiameter || reportDiameter;

  const meterNumber =
    sanitizeCadastralText(
      installationReport?.waterDetail?.meterNumber ??
        installationReport?.meterNumber
    ) || sanitizeCadastralText(solicitud?.numeroMedidor);

  const accountNumber = sanitizeCadastralText(solicitud?.numeroCuenta);

  const parsedSolicitudCoords = parseSolicitudCoordinates(
    solicitud?.coordenadas
  );
  const reportLocation =
    installationReport?.waterDetail?.location ??
    installationReport?.sewerDetail?.inspectionBoxLocation ??
    installationReport?.location;
  const reportLat =
    reportLocation?.latitude != null ? String(reportLocation.latitude) : '';
  const reportLng =
    reportLocation?.longitude != null ? String(reportLocation.longitude) : '';

  const latitude = reportLat || parsedSolicitudCoords?.latitude || '';
  const longitude = reportLng || parsedSolicitudCoords?.longitude || '';

  const installationDate = installationReport?.installationDate
    ? installationReport.installationDate.split('T')[0]
    : '';

  return {
    cadastralKey,
    exactAddress,
    serviceType: resolvedServiceType ?? 'AGUA_POTABLE',
    connectionDiameter,
    meterNumber,
    accountNumber,
    longitude,
    latitude,
    installationDate,
    isCadastralKeyFromSolicitud: Boolean(
      solicitudCadastralKey || reportCadastralKey || propCadastralKey
    ),
    isAddressFromSolicitud: Boolean(
      solicitudAddress || reportAddress || propAddress
    ),
    isServiceTypeFromSolicitud: resolvedServiceType !== null,
    isDiameterFromSolicitud: Boolean(solicitudDiameter),
    isDiameterLocked: Boolean(connectionDiameter)
  };
};
