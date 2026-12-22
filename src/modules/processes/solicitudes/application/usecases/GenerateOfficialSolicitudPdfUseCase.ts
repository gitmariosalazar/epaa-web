/**
 * APPLICATION — GenerateOfficialSolicitudPdfUseCase
 *
 * SRP: Orchestrates mapping domain form state + official solicitud draft into
 *      an `OfficialSolicitudPdfPayload` and produces a ready-to-download/upload PDF `File`.
 * DIP: Depends exclusively on `OfficialSolicitudPdfPort`.
 */

import type {
  OfficialSolicitudFormDraft,
  OfficialSolicitudPdfPayload
} from '../../domain/models/OfficialSolicitudForm';
import type { OfficialSolicitudPdfPort } from '../../domain/ports/OfficialSolicitudPdfPort';
import type { SolicitudForm } from '../../presentation/pages/solicitud-nueva/types';

export interface GenerateOfficialSolicitudPdfInput {
  readonly form: SolicitudForm;
  readonly draft: OfficialSolicitudFormDraft;
  readonly includeDrawnSignature: boolean;
  readonly blankCroquisForManualDrawing?: boolean;
  readonly resolvedParishName?: string;
}

export class GenerateOfficialSolicitudPdfUseCase {
  private readonly pdfPort: OfficialSolicitudPdfPort;

  constructor(pdfPort: OfficialSolicitudPdfPort) {
    this.pdfPort = pdfPort;
  }

  async execute(input: GenerateOfficialSolicitudPdfInput): Promise<File> {
    const {
      form,
      draft,
      includeDrawnSignature,
      blankCroquisForManualDrawing = false,
      resolvedParishName
    } = input;
    const isJuridica = form.tipo_persona === 'JURIDICA';
    const fullName = isJuridica
      ? form.nombres.trim()
      : `${form.nombres.trim()} ${form.apellidos.trim()}`.trim();

    const logoUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/epaa.png`
        : '/epaa.png';

    const payload: OfficialSolicitudPdfPayload = {
      issueDate: new Date(),
      cadastralKey: String(form.detalles?.clave_catastral ?? '').trim(),
      applicantFullName: fullName,
      applicantFirstNames: form.nombres.trim(),
      applicantLastNames: isJuridica ? '' : form.apellidos.trim(),
      applicantIdNumber: form.cedula.trim(),
      applicantEmail: form.email.trim(),
      applicantCellPhone: form.telefono.trim(),
      applicantHomePhone: draft.homePhone.trim(),
      mainStreet: String(form.detalles?.calle_principal ?? '').trim(),
      houseNumber: draft.houseNumber.trim(),
      intersectionStreet: String(form.detalles?.calle_secundaria ?? '').trim(),
      parish:
        resolvedParishName?.trim() ||
        String(form.detalles?.parroquia ?? '').trim(),
      neighborhood: String(form.detalles?.barrio ?? '').trim(),
      reference: String(form.detalles?.referencia ?? '').trim(),
      waterServices: draft.waterServices,
      waterOtherDetail: draft.waterOtherDetail.trim(),
      sewerServices: draft.sewerServices,
      sewerHousingCount: draft.sewerHousingCount.trim(),
      sewerPitCount: draft.sewerPitCount.trim(),
      sewerOtherDetail: draft.sewerOtherDetail.trim(),
      croquisOrigin: blankCroquisForManualDrawing
        ? 'FREEHAND'
        : draft.croquisOrigin,
      croquisImageDataUrl: blankCroquisForManualDrawing
        ? null
        : draft.croquisImageDataUrl,
      isPrintableBlankCroquis: blankCroquisForManualDrawing,
      coordinates: blankCroquisForManualDrawing ? null : draft.coordinates,
      signatureImageDataUrl:
        includeDrawnSignature && !blankCroquisForManualDrawing
          ? draft.drawnSignatureDataUrl
          : null,
      logoUrl
    };

    const blob = await this.pdfPort.generatePdfBlob(payload);
    const safeId = (form.cedula || 'solicitud').replace(/[^a-zA-Z0-9_-]/g, '');
    const suffix = blankCroquisForManualDrawing
      ? 'plantilla-manual'
      : includeDrawnSignature
        ? 'firmada'
        : 'borrador';
    return new File([blob], `solicitud-epaa-serv-${safeId}-${suffix}.pdf`, {
      type: 'application/pdf',
      lastModified: Date.now()
    });
  }
}
