import type { RequestDetailByClientResponse } from '../models/Solicitud';

const DIAMETER_KEYS = [
  'diametro_solicitado',
  'diametroSolicitado',
  'diametro',
  'connectionDiameter',
  'diametro_conexion',
  'diametroConexion'
] as const;

const parseAdditionalData = (
  raw: unknown
): Record<string, unknown> | null => {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
    return null;
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return null;
};

/**
 * Pure domain policy (SRP) that extracts the requested connection diameter
 * from a solicitud's `datosAdicionales` without mutating its stored value.
 */
export const extractSolicitudConnectionDiameter = (
  solicitud?: Pick<RequestDetailByClientResponse, 'datosAdicionales'> | null
): string => {
  const additionalData = parseAdditionalData(solicitud?.datosAdicionales);
  if (!additionalData) return '';

  for (const key of DIAMETER_KEYS) {
    const value = additionalData[key];
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
  }

  return '';
};
