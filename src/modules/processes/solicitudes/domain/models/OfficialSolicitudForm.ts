/**
 * DOMAIN — Official Solicitud Form Models (EPAA-SERV "Solicitud de Servicios Varios")
 *
 * Pure domain types with zero framework or infrastructure dependencies.
 * Strict TypeScript: zero `any`.
 */

export type OfficialSolicitudMode = 'TEMPLATE' | 'UPLOAD_PDF';

export type CroquisOrigin =
  | 'GOOGLE_MAPS'
  | 'FREEHAND'
  | 'UPLOADED_IMAGE'
  | 'EXTERNAL_PDF';

export type MapCaptureProviderPreference = 'auto' | 'free';

export type SignatureMode = 'DOWNLOAD_AND_UPLOAD_SIGNED' | 'DRAWN_SIGNATURE';

export type WaterServiceOption =
  | 'AMPLIACION_RED'
  | 'EMPATES_REDES'
  | 'DERIVACION_COLUMNA'
  | 'CONEXION_AGUA_POTABLE'
  | 'CONEXION_ADICIONAL_AGUA_POTABLE'
  | 'OTROS';

export type SewerServiceOption =
  | 'CONEXION_VIVIENDAS'
  | 'CAJA_POZOS'
  | 'POZO_SEPTICO'
  | 'CONEXION_ALCANTARILLADO'
  | 'CONEXION_ADICIONAL_ALCANTARILLADO'
  | 'OTROS';

export interface MapCoordinates {
  readonly lat: number;
  readonly lng: number;
  readonly zoom: number;
}

export type StaticMapType = 'roadmap' | 'hybrid';

export interface CanvasPoint {
  readonly x: number;
  readonly y: number;
}

export interface CroquisStrokeElement {
  readonly id: string;
  readonly kind: 'stroke';
  readonly color: string;
  readonly width: number;
  readonly points: readonly CanvasPoint[];
}

export interface CroquisLineElement {
  readonly id: string;
  readonly kind: 'line' | 'arrow';
  readonly color: string;
  readonly width: number;
  readonly start: CanvasPoint;
  readonly end: CanvasPoint;
}

export interface CroquisTextElement {
  readonly id: string;
  readonly kind: 'text';
  readonly color: string;
  readonly fontSize: number;
  readonly position: CanvasPoint;
  readonly text: string;
}

export interface CroquisMarkerElement {
  readonly id: string;
  readonly kind: 'marker';
  readonly color: string;
  readonly position: CanvasPoint;
  readonly label: string;
}

export type CroquisCanvasElement =
  | CroquisStrokeElement
  | CroquisLineElement
  | CroquisTextElement
  | CroquisMarkerElement;

export interface OfficialSolicitudFormDraft {
  readonly mode: OfficialSolicitudMode;
  readonly waterServices: readonly WaterServiceOption[];
  readonly waterOtherDetail: string;
  readonly sewerServices: readonly SewerServiceOption[];
  readonly sewerHousingCount: string;
  readonly sewerPitCount: string;
  readonly sewerOtherDetail: string;
  readonly houseNumber: string;
  readonly homePhone: string;
  readonly lotOver5000m2: boolean;
  readonly croquisOrigin: CroquisOrigin;
  readonly coordinates: MapCoordinates | null;
  readonly mapBackgroundDataUrl: string | null;
  readonly croquisImageDataUrl: string | null;
  readonly signatureMode: SignatureMode;
  readonly drawnSignatureDataUrl: string | null;
  readonly signedPdfFile: File | null;
  readonly signedPdfGeneratedAutomatically: boolean;
}

export interface OfficialSolicitudPdfPayload {
  readonly issueDate: Date;
  readonly cadastralKey: string;
  readonly applicantFullName: string;
  readonly applicantFirstNames: string;
  readonly applicantLastNames: string;
  readonly applicantIdNumber: string;
  readonly applicantEmail: string;
  readonly applicantCellPhone: string;
  readonly applicantHomePhone: string;
  readonly mainStreet: string;
  readonly houseNumber: string;
  readonly intersectionStreet: string;
  readonly parish: string;
  readonly neighborhood: string;
  readonly reference: string;
  readonly waterServices: readonly WaterServiceOption[];
  readonly waterOtherDetail: string;
  readonly sewerServices: readonly SewerServiceOption[];
  readonly sewerHousingCount: string;
  readonly sewerPitCount: string;
  readonly sewerOtherDetail: string;
  readonly croquisOrigin: CroquisOrigin;
  readonly croquisImageDataUrl: string | null;
  readonly isPrintableBlankCroquis?: boolean;
  readonly coordinates: MapCoordinates | null;
  readonly signatureImageDataUrl: string | null;
  readonly logoUrl: string;
}

export interface OfficialSolicitudMetadata {
  readonly mode: OfficialSolicitudMode;
  readonly croquis_origen: CroquisOrigin;
  readonly firma_modo: SignatureMode | 'PDF_EXTERNO';
  readonly servicios_agua_potable: readonly WaterServiceOption[];
  readonly agua_potable_otros?: string;
  readonly servicios_alcantarillado: readonly SewerServiceOption[];
  readonly alcantarillado_viviendas?: string;
  readonly alcantarillado_pozos?: string;
  readonly alcantarillado_otros?: string;
  readonly numero_casa?: string;
  readonly telefono_domicilio?: string;
  readonly lote_mayor_5000m2: boolean;
}

export const OFFICIAL_SOLICITUD_DOCUMENT_TYPE_ID = '10';
export const OFFICIAL_SOLICITUD_DOCUMENT_DESCRIPTION =
  'Solicitud de Servicios Varios (EPAA-SERV) y Croquis de Ubicación';
