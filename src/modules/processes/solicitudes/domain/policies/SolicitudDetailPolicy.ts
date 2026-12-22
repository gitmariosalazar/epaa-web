import type {
  DocumentoAdjuntoResponse,
  SolicitudOrdenTrabajoResponse
} from '../models/Solicitud';
import { OFFICIAL_SOLICITUD_DOCUMENT_TYPE_ID } from '../models/OfficialSolicitudForm';

/**
 * Políticas de dominio para el detalle de una solicitud (Portal Empresarial).
 *
 * SRP: Centraliza reglas puras sobre documentos rechazados, órdenes de trabajo
 *      y normalización del comprobante de pago.
 * OCP: Agregar estados o tipos de OT se hace aquí sin modificar la página ni componentes.
 */

const REJECTED_DOCUMENT_STATUSES: ReadonlySet<string> = new Set([
  'RECHAZADO',
  'INVALIDO'
]);

const CROQUIS_KEYWORDS: readonly string[] = Object.freeze([
  'croquis',
  'epaa-serv',
  'solicitud de servicios varios'
]);

const UPLOADS_PREFIX = '/uploads/connection-documents/';

export const isRejectedDocument = (
  doc: Pick<DocumentoAdjuntoResponse, 'estadoValidacion'>
): boolean =>
  REJECTED_DOCUMENT_STATUSES.has((doc.estadoValidacion ?? '').toUpperCase());

export const isOfficialCroquisDocument = (
  doc: Pick<DocumentoAdjuntoResponse, 'tipodocumento' | 'descripcionAdicional'>
): boolean => {
  if (Number(doc.tipodocumento) === Number(OFFICIAL_SOLICITUD_DOCUMENT_TYPE_ID)) {
    return true;
  }

  const normalizedDesc = (doc.descripcionAdicional ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  return CROQUIS_KEYWORDS.some((keyword) => normalizedDesc.includes(keyword));
};

export const getRejectedDocuments = (
  documentos?: readonly DocumentoAdjuntoResponse[] | null
): DocumentoAdjuntoResponse[] => {
  if (!documentos?.length) return [];
  return documentos.filter(isRejectedDocument);
};

/**
 * Mapea rutas internas `/uploads/connection-documents/<file>` al endpoint de preview.
 */
export const resolveDocumentPreviewUrl = (
  url?: string | null
): string | undefined => {
  if (!url) return undefined;
  if (url.startsWith(UPLOADS_PREFIX)) {
    const filename = url.slice(UPLOADS_PREFIX.length);
    return `/files/connection_documents/${filename}/preview`;
  }
  return url;
};

/**
 * Construye el descriptor de documento del comprobante de pago para el visor.
 */
export const createPaymentReceiptDocument = (
  urlComprobante?: string | null
): DocumentoAdjuntoResponse | null => {
  if (!urlComprobante) return null;
  return {
    id: '',
    tipodocumento: 'COMPROBANTE_PAGO_INSPECCION',
    url: resolveDocumentPreviewUrl(urlComprobante) || urlComprobante,
    estadoValidacion: 'PENDIENTE',
    observacion: null
  };
};

/**
 * Localiza la orden de trabajo de inspección asociada a la solicitud.
 */
export const findInspectionWorkOrder = (
  workOrders: readonly SolicitudOrdenTrabajoResponse[],
  solicitudNumero?: string | null
): SolicitudOrdenTrabajoResponse | undefined => {
  if (solicitudNumero) {
    const byCode = workOrders.find((wo) => wo.codigoOrden === solicitudNumero);
    if (byCode) return byCode;
  }
  return workOrders.find((wo) => wo.tipoOrden === 'INSPECCION');
};

/**
 * Determina si la inspección técnica en campo ya fue completada en la OT.
 */
export const isInspectionWorkOrderCompleted = (
  workOrders: readonly SolicitudOrdenTrabajoResponse[],
  solicitudNumero?: string | null
): boolean => {
  if (!solicitudNumero) return false;
  return (
    workOrders.find((wo) => wo.codigoOrden === solicitudNumero)?.estadoOt ===
    'INSPECCION_COMPLETADA'
  );
};

/**
 * Localiza la orden de trabajo de instalación asociada a la solicitud.
 */
export const findInstallationWorkOrder = (
  workOrders: readonly SolicitudOrdenTrabajoResponse[]
): SolicitudOrdenTrabajoResponse | undefined =>
  workOrders.find((wo) => wo.tipoOrden === 'INSTALACION');
