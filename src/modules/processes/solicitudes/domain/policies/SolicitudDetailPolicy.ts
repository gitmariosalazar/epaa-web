import type {
  DocumentoAdjuntoResponse,
  ExpedienteResponse,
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
 * Localiza la orden de trabajo de instalación activa/más reciente asociada a la solicitud.
 */
export const findInstallationWorkOrder = (
  workOrders: readonly SolicitudOrdenTrabajoResponse[]
): SolicitudOrdenTrabajoResponse | undefined => {
  const installationOrders = workOrders.filter(
    (wo) => wo.tipoOrden === 'INSTALACION'
  );
  if (installationOrders.length === 0) return undefined;
  return (
    installationOrders.find(
      (wo) => wo.estadoOt !== 'RECHAZADA_TECNICA' && wo.estadoOt !== 'ANULADA'
    ) ?? installationOrders[installationOrders.length - 1]
  );
};

/**
 * Determina si la solicitud tiene una instalación en curso en campo (Fase 13).
 */
export const isInstallationInProgress = (
  solicitud?: Pick<ExpedienteResponse, 'estado'> | null
): boolean => solicitud?.estado === 'INSTALACION_EN_PROCESO';

/**
 * Determina si la solicitud tuvo una instalación fallida y requiere re-emitir OT.
 */
export const canReemitInstallationOrder = (
  solicitud?: Pick<ExpedienteResponse, 'estado'> | null
): boolean => solicitud?.estado === 'INSTALACION_FALLIDA';

/**
 * Determina si la solicitud se encuentra en Fase 9 (revisión de informe técnico).
 */
export const isInspectionReportInReviewPhase = (
  solicitud?: Pick<ExpedienteResponse, 'estado' | 'informeId'> | null
): boolean => {
  if (!solicitud) return false;
  return (
    solicitud.estado === 'INFORME_EN_REVISION' ||
    (solicitud.estado === 'INSPECCION_EN_PROCESO' &&
      Boolean(solicitud.informeId))
  );
};

/**
 * Determina si el informe técnico ya cuenta con su PDF firmado cargado.
 */
export const hasSignedInspectionReport = (
  solicitud?: Pick<ExpedienteResponse, 'urlInformeFirmado'> | null
): boolean => Boolean(solicitud?.urlInformeFirmado?.trim());

/**
 * Regla de compuerta de Fase 9:
 * Solo permite emitir dictamen (aprobar o rechazar) una vez cargado el PDF firmado.
 */
export const canEmitInspectionVerdict = (
  solicitud?: Pick<
    ExpedienteResponse,
    'estado' | 'informeId' | 'urlInformeFirmado'
  > | null
): boolean =>
  isInspectionReportInReviewPhase(solicitud) &&
  hasSignedInspectionReport(solicitud);
