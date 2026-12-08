import type { CreateIncidentRequest } from '../../../domain/schemas/dtos/request/create-incident.request';

export interface CreateIncidentFormValues {
  connectionId: string;
  readingId: string;
  incidentTypeId: string;
  reportDescription: string;
  referenceAddress: string;
  reportOrigin: CreateIncidentRequest['reportOrigin'];
  priority: NonNullable<CreateIncidentRequest['priority']>;
  latitude: string;
  longitude: string;
  images: string[];
}

export interface CreateIncidentValidationResult {
  isValid: boolean;
  errorTitle?: string;
  errorMessage?: string;
}

/**
 * Default fallback center (Antonio Ante / Atuntaqui — EPAA-AA service area)
 * used when the operator opens the map without prior GPS or connection coordinates.
 */
export const DEFAULT_INCIDENT_MAP_CENTER: readonly [number, number] = [
  0.3392,
  -78.1941
];

/**
 * ValidateCreateIncidentFormUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 *  - SRP: Single source of truth for validating incident creation inputs and
 *    building the domain `CreateIncidentRequest` payload.
 *  - OCP: Validation rules can be extended without duplicating logic across
 *    `CreateIncidentPage` and `CreateIncidentModal`.
 *  - DIP: Depends exclusively on the domain DTO `CreateIncidentRequest`.
 */
export class ValidateCreateIncidentFormUseCase {
  validate(form: CreateIncidentFormValues): CreateIncidentValidationResult {
    const rawTypeId = form.incidentTypeId.trim();
    const parsedTypeId = Number(rawTypeId);
    if (!rawTypeId || !Number.isFinite(parsedTypeId)) {
      return {
        isValid: false,
        errorTitle: 'Tipo de Incidente Requerido',
        errorMessage: 'Por favor seleccione un tipo de incidente válido.'
      };
    }

    if (!form.reportDescription.trim()) {
      return {
        isValid: false,
        errorTitle: 'Descripción Requerida',
        errorMessage: 'Por favor describa el reporte detalladamente.'
      };
    }

    if (!form.referenceAddress.trim()) {
      return {
        isValid: false,
        errorTitle: 'Dirección Requerida',
        errorMessage: 'Por favor ingrese la dirección de referencia.'
      };
    }

    const latStr = form.latitude.trim();
    const lngStr = form.longitude.trim();
    const parsedLat = Number(latStr);
    const parsedLng = Number(lngStr);
    if (
      !latStr ||
      !lngStr ||
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng)
    ) {
      return {
        isValid: false,
        errorTitle: 'Ubicación GPS Requerida',
        errorMessage:
          'Por favor capture la ubicación GPS actual o seleccione el punto en el mapa.'
      };
    }

    if (!form.images || form.images.length === 0) {
      return {
        isValid: false,
        errorTitle: 'Evidencia Fotográfica Requerida',
        errorMessage: 'Por favor cargue al menos una imagen de evidencia.'
      };
    }

    return { isValid: true };
  }

  buildRequest(form: CreateIncidentFormValues): CreateIncidentRequest {
    const trimmedReadingId = form.readingId.trim();
    const parsedReadingId = trimmedReadingId ? Number(trimmedReadingId) : null;

    return {
      connectionId: form.connectionId.trim() || null,
      readingId:
        parsedReadingId !== null && Number.isFinite(parsedReadingId)
          ? parsedReadingId
          : null,
      incidentTypeId: Number(form.incidentTypeId.trim()),
      reportDescription: form.reportDescription.trim(),
      referenceAddress: form.referenceAddress.trim() || null,
      reportOrigin: form.reportOrigin,
      priority: form.priority,
      latitude: form.latitude.trim() ? Number(form.latitude.trim()) : null,
      longitude: form.longitude.trim() ? Number(form.longitude.trim()) : null,
      images: form.images.length > 0 ? form.images : []
    };
  }
}
