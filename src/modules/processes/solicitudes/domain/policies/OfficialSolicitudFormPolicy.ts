/**
 * DOMAIN — Official Solicitud Form Policies (SRP + OCP)
 */

import type { Tramite } from '@/modules/tramites/domain/models/Tramite';
import type {
  OfficialSolicitudFormDraft,
  OfficialSolicitudMetadata,
  SewerServiceOption,
  WaterServiceOption
} from '../models/OfficialSolicitudForm';

export interface ServiceOptionCatalogItem<TCode extends string> {
  readonly code: TCode;
  readonly label: string;
}

export const WATER_SERVICE_OPTIONS: readonly ServiceOptionCatalogItem<WaterServiceOption>[] =
  Object.freeze([
    { code: 'AMPLIACION_RED', label: 'Ampliación de la red' },
    { code: 'EMPATES_REDES', label: 'Empates de redes' },
    { code: 'DERIVACION_COLUMNA', label: 'Derivación de columna de agua' },
    { code: 'CONEXION_AGUA_POTABLE', label: 'Conexión de agua potable' },
    {
      code: 'CONEXION_ADICIONAL_AGUA_POTABLE',
      label: 'Conexión adicional de agua potable'
    },
    { code: 'OTROS', label: 'Otros' }
  ]);

export const SEWER_SERVICE_OPTIONS: readonly ServiceOptionCatalogItem<SewerServiceOption>[] =
  Object.freeze([
    { code: 'CONEXION_VIVIENDAS', label: 'Conexión (N° viviendas)' },
    { code: 'CAJA_POZOS', label: 'Caja de pozos' },
    { code: 'POZO_SEPTICO', label: 'Pozo séptico' },
    { code: 'CONEXION_ALCANTARILLADO', label: 'Conexión de alcantarillado' },
    {
      code: 'CONEXION_ADICIONAL_ALCANTARILLADO',
      label: 'Conexión adicional de alcantarillado'
    },
    { code: 'OTROS', label: 'Otros' }
  ]);

export const EPAA_DEFAULT_MAP_CENTER = Object.freeze({
  lat: 0.3326,
  lng: -78.2137,
  zoom: 17
});

export const MAX_OFFICIAL_PDF_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_CROQUIS_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function createInitialOfficialSolicitudDraft(
  selectedConnectionType?: string,
  tramite?: Tramite | null
): OfficialSolicitudFormDraft {
  const defaultWater: WaterServiceOption[] = [];
  const defaultSewer: SewerServiceOption[] = [];

  if (
    selectedConnectionType === 'ALCANTARILLADO' ||
    tramite?.categoria === 'alcantarillado'
  ) {
    defaultSewer.push('CONEXION_ALCANTARILLADO');
  } else if (selectedConnectionType === 'AMBAS') {
    defaultWater.push('CONEXION_AGUA_POTABLE');
    defaultSewer.push('CONEXION_ALCANTARILLADO');
  } else {
    defaultWater.push('CONEXION_AGUA_POTABLE');
  }

  return {
    mode: 'TEMPLATE',
    waterServices: defaultWater,
    waterOtherDetail: '',
    sewerServices: defaultSewer,
    sewerHousingCount: '',
    sewerPitCount: '',
    sewerOtherDetail: '',
    houseNumber: '',
    homePhone: '',
    lotOver5000m2: false,
    croquisOrigin: 'GOOGLE_MAPS',
    coordinates: null,
    mapBackgroundDataUrl: null,
    croquisImageDataUrl: null,
    signatureMode: 'DOWNLOAD_AND_UPLOAD_SIGNED',
    drawnSignatureDataUrl: null,
    signedPdfFile: null,
    signedPdfGeneratedAutomatically: false
  };
}

export function validateOfficialSolicitudDraft(
  draft: OfficialSolicitudFormDraft
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (draft.mode === 'UPLOAD_PDF') {
    if (!draft.signedPdfFile) {
      errors.signedPdfFile =
        'Debe adjuntar el archivo PDF de la Solicitud de Servicios Varios firmada.';
    }
    return errors;
  }

  if (draft.waterServices.length === 0 && draft.sewerServices.length === 0) {
    errors.services =
      'Debe seleccionar al menos un servicio solicitado (Agua Potable o Alcantarillado).';
  }

  if (draft.waterServices.includes('OTROS') && !draft.waterOtherDetail.trim()) {
    errors.waterOtherDetail =
      'Especifique el detalle en "Otros" de Agua Potable.';
  }

  if (draft.sewerServices.includes('OTROS') && !draft.sewerOtherDetail.trim()) {
    errors.sewerOtherDetail =
      'Especifique el detalle en "Otros" de Alcantarillado.';
  }

  if (!draft.croquisImageDataUrl) {
    errors.croquis =
      'Debe elaborar o capturar el Croquis de Ubicación del predio (desde mapa, a mano alzada o subiendo una imagen).';
  }

  if (draft.signatureMode === 'DOWNLOAD_AND_UPLOAD_SIGNED') {
    if (!draft.signedPdfFile) {
      errors.signedPdfFile =
        'Descargue la solicitud generada, fírmela (electrónicamente con FirmaEC o de forma física) y suba el PDF firmado para continuar.';
    }
  } else {
    if (!draft.drawnSignatureDataUrl) {
      errors.drawnSignature =
        'Debe trazar la firma del propietario en el recuadro de firma.';
    }
    if (!draft.signedPdfFile) {
      errors.signedPdfFile =
        'Presione "Generar y Adjuntar Solicitud PDF Firmada" para adjuntar el documento oficial firmado.';
    }
  }

  return errors;
}

export function buildOfficialSolicitudMetadata(
  draft: OfficialSolicitudFormDraft
): OfficialSolicitudMetadata {
  return {
    mode: draft.mode,
    croquis_origen:
      draft.mode === 'UPLOAD_PDF' ? 'EXTERNAL_PDF' : draft.croquisOrigin,
    firma_modo:
      draft.mode === 'UPLOAD_PDF' ? 'PDF_EXTERNO' : draft.signatureMode,
    servicios_agua_potable: [...draft.waterServices],
    ...(draft.waterOtherDetail.trim()
      ? { agua_potable_otros: draft.waterOtherDetail.trim() }
      : {}),
    servicios_alcantarillado: [...draft.sewerServices],
    ...(draft.sewerHousingCount.trim()
      ? { alcantarillado_viviendas: draft.sewerHousingCount.trim() }
      : {}),
    ...(draft.sewerPitCount.trim()
      ? { alcantarillado_pozos: draft.sewerPitCount.trim() }
      : {}),
    ...(draft.sewerOtherDetail.trim()
      ? { alcantarillado_otros: draft.sewerOtherDetail.trim() }
      : {}),
    ...(draft.houseNumber.trim()
      ? { numero_casa: draft.houseNumber.trim() }
      : {}),
    ...(draft.homePhone.trim()
      ? { telefono_domicilio: draft.homePhone.trim() }
      : {}),
    lote_mayor_5000m2: draft.lotOver5000m2
  };
}

export function validateUploadedOfficialPdfFile(file: File): string | null {
  const isPdfOrImage =
    file.type === 'application/pdf' ||
    file.type.startsWith('image/') ||
    file.name.toLowerCase().endsWith('.pdf');

  if (!isPdfOrImage) {
    return 'Formato no soportado. Suba la solicitud en formato PDF (recomendado) o imagen legible.';
  }

  if (file.size > MAX_OFFICIAL_PDF_SIZE_BYTES) {
    return 'El archivo supera el tamaño máximo permitido de 15 MB.';
  }

  return null;
}

export function validateUploadedCroquisImageFile(file: File): string | null {
  const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/webp'];
  const lowerName = file.name.toLowerCase();
  const hasAllowedExtension =
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.webp');

  if (!allowedMimeTypes.includes(file.type) && !hasAllowedExtension) {
    return 'Formato no soportado para el croquis. Sube una imagen PNG, JPG o WEBP.';
  }

  if (file.size > MAX_CROQUIS_IMAGE_SIZE_BYTES) {
    return 'La imagen del croquis supera el tamaño máximo permitido de 10 MB.';
  }

  return null;
}
