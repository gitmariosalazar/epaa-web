/**
 * DOMAIN MAPPER (SRP) — OfficialSolicitudDetailMapper
 *
 * Pure functions mapping an existing `RequestDetailByClientResponse` to `SolicitudForm`
 * and initial `OfficialSolicitudFormDraft` (zero `any`).
 */

import type { RequestDetailByClientResponse } from '../models/Solicitud';
import type {
  MapCoordinates,
  OfficialSolicitudFormDraft,
  SewerServiceOption,
  WaterServiceOption
} from '../models/OfficialSolicitudForm';
import {
  createInitialOfficialSolicitudDraft,
  SEWER_SERVICE_OPTIONS,
  WATER_SERVICE_OPTIONS
} from '../policies/OfficialSolicitudFormPolicy';
import type { SolicitudForm } from '../../presentation/pages/solicitud-nueva/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function parseAddressParts(rawAddress: string): {
  callePrincipal: string;
  calleSecundaria: string;
  barrio: string;
  parroquia: string;
} {
  const clean = rawAddress.trim();
  if (!clean) {
    return { callePrincipal: '', calleSecundaria: '', barrio: '', parroquia: '' };
  }

  const parishMatch = /Parroquia:\s*([^,]+)/i.exec(clean);
  const sectorMatch = /Sector:\s*([^,]+)/i.exec(clean);
  const streetSegment = clean.split(/,\s*Sector:/i)[0]?.trim() ?? clean;
  const streetParts = streetSegment.split(/\s+y\s+/i);

  return {
    callePrincipal: streetParts[0]?.trim() ?? clean,
    calleSecundaria: streetParts.slice(1).join(' y ').trim(),
    barrio: sectorMatch?.[1]?.trim() ?? '',
    parroquia: parishMatch?.[1]?.trim() ?? ''
  };
}

function parseCoordinatesString(raw: string | null | undefined): MapCoordinates | null {
  if (!raw) return null;

  const wktMatch = /POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)/i.exec(raw);
  if (wktMatch) {
    const lng = Number(wktMatch[1]);
    const lat = Number(wktMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng, zoom: 17 };
    }
  }

  const pairMatch = /(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/.exec(raw);
  if (pairMatch) {
    const lat = Number(pairMatch[1]);
    const lng = Number(pairMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng, zoom: 17 };
    }
  }

  return null;
}

const VALID_WATER_CODES = new Set<string>(
  WATER_SERVICE_OPTIONS.map((item) => item.code)
);
const VALID_SEWER_CODES = new Set<string>(
  SEWER_SERVICE_OPTIONS.map((item) => item.code)
);

function parseWaterServices(raw: unknown): WaterServiceOption[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is WaterServiceOption =>
      typeof item === 'string' && VALID_WATER_CODES.has(item)
  );
}

function parseSewerServices(raw: unknown): SewerServiceOption[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is SewerServiceOption =>
      typeof item === 'string' && VALID_SEWER_CODES.has(item)
  );
}

export function mapRequestDetailToSolicitudForm(
  solicitud: RequestDetailByClientResponse
): SolicitudForm {
  const isJuridica = solicitud.tipoPersona === 'JURIDICA';
  const extra: Record<string, unknown> = isRecord(solicitud.datosAdicionales)
    ? solicitud.datosAdicionales
    : {};

  const parsedAddress = parseAddressParts(solicitud.direccion ?? '');

  const nombres = isJuridica
    ? solicitud.company?.businessName ||
      asString(extra.nombres) ||
      solicitud.clienteId
    : solicitud.person?.firstName || asString(extra.nombres);

  const apellidos = isJuridica
    ? ''
    : solicitud.person?.lastName || asString(extra.apellidos);

  const cedula = isJuridica
    ? solicitud.company?.ruc || solicitud.clienteId
    : solicitud.person?.personId || solicitud.clienteId;

  const email = isJuridica
    ? solicitud.company?.emails?.[0]?.correo || asString(extra.email)
    : solicitud.person?.emails?.[0]?.correo || asString(extra.email);

  const telefono = isJuridica
    ? solicitud.company?.phones?.[0]?.numero || asString(extra.telefono)
    : solicitud.person?.phones?.[0]?.numero || asString(extra.telefono);

  const rawClave = solicitud.claveCatastral?.trim() ?? '';
  const claveCatastral =
    rawClave && rawClave.toLowerCase() !== 'null' ? rawClave : '';

  return {
    cedula,
    nombres,
    apellidos,
    email,
    telefono,
    tipo_persona: isJuridica ? 'JURIDICA' : 'NATURAL',
    detalles: {
      tipo_acometida: solicitud.tipoAcometida,
      tipo_uso: solicitud.usoPredio,
      clave_catastral: claveCatastral,
      calle_principal: parsedAddress.callePrincipal,
      calle_secundaria: parsedAddress.calleSecundaria,
      barrio: parsedAddress.barrio,
      parroquia: parsedAddress.parroquia,
      referencia: asString(extra.referencia),
      diametro_solicitado: asString(extra.diametro_solicitado),
      observaciones: asString(extra.observaciones)
    }
  };
}

export function mapRequestDetailToOfficialSolicitudDraft(
  solicitud: RequestDetailByClientResponse
): OfficialSolicitudFormDraft {
  const baseDraft = createInitialOfficialSolicitudDraft(
    solicitud.tipoAcometida,
    null
  );

  const extra: Record<string, unknown> = isRecord(solicitud.datosAdicionales)
    ? solicitud.datosAdicionales
    : {};
  const savedOfficial = isRecord(extra.solicitud_oficial)
    ? extra.solicitud_oficial
    : null;

  const savedWater = savedOfficial
    ? parseWaterServices(savedOfficial.servicios_agua_potable)
    : [];
  const savedSewer = savedOfficial
    ? parseSewerServices(savedOfficial.servicios_alcantarillado)
    : [];

  return {
    ...baseDraft,
    waterServices:
      savedWater.length > 0 || savedSewer.length > 0
        ? savedWater
        : baseDraft.waterServices,
    waterOtherDetail: savedOfficial
      ? asString(savedOfficial.agua_potable_otros)
      : '',
    sewerServices:
      savedWater.length > 0 || savedSewer.length > 0
        ? savedSewer
        : baseDraft.sewerServices,
    sewerHousingCount: savedOfficial
      ? asString(savedOfficial.alcantarillado_viviendas)
      : '',
    sewerPitCount: savedOfficial
      ? asString(savedOfficial.alcantarillado_pozos)
      : '',
    sewerOtherDetail: savedOfficial
      ? asString(savedOfficial.alcantarillado_otros)
      : '',
    houseNumber: savedOfficial ? asString(savedOfficial.numero_casa) : '',
    homePhone: savedOfficial
      ? asString(savedOfficial.telefono_domicilio)
      : '',
    lotOver5000m2: Boolean(savedOfficial?.lote_mayor_5000m2),
    coordinates: parseCoordinatesString(solicitud.coordenadas),
    signedPdfFile: null,
    signedPdfGeneratedAutomatically: false
  };
}
