import type { FileRepository } from '@/shared/files/domain/repositories/FileRepository';
import { FetchFileWithFallbackUseCase } from '@/shared/files/application/usecases/FetchFileWithFallbackUseCase';
import type { ProcessWorkOrderRepository } from '../../domain/repositories/process-work-order.interface.repository';
import type { CreateWorkOrderFromIncidentCommand } from '../../domain/schemas/dto/process-work-order.commands';
import type { ProcessWorkOrderResponse } from '../../domain/schemas/dto/response/process-work-order.response';
import { EVIDENCE_STAGES } from '../../domain/constants/evidence-stage';
import { CreateWorkOrderFromIncidentUseCase } from './CreateWorkOrderFromIncidentUseCase';
import { AddWorkOrderAttachmentUseCase } from './AddWorkOrderAttachmentUseCase';

const MAX_FILES_PER_ATTACHMENT_BATCH = 10;
const MAX_REFERENCES_PER_BATCH = 20;

export interface CreateWorkOrderFromIncidentWithEvidenceCommand
  extends CreateWorkOrderFromIncidentCommand {
  /** Usuario autenticado que genera la OT (respaldo si el backend no devuelve createdByUserId). */
  createdByUserId?: string;
  /** Rutas/URLs de las fotos del reporte del incidente a adjuntar como REPORTE_INICIAL. */
  incidentPhotoPaths?: readonly string[];
}

export interface CreateWorkOrderFromIncidentWithEvidenceResult {
  workOrder: ProcessWorkOrderResponse | null;
  evidenceUploaded: boolean;
  attachedCount: number;
  failedCount: number;
  evidenceError?: string;
}

function isLegacyMissingFilesRejection(error: unknown): boolean {
  const err = error as {
    response?: { status?: number; data?: { message?: string | string[] } };
    message?: string;
  };
  const status = err?.response?.status;
  const rawMsg = err?.response?.data?.message ?? err?.message ?? '';
  const msg = Array.isArray(rawMsg) ? rawMsg.join(' ') : String(rawMsg);
  return (
    status === 400 &&
    msg.toLowerCase().includes('files') &&
    !msg.toLowerCase().includes('existingfilepaths')
  );
}

/**
 * Crea una Orden de Trabajo desde un incidente y vincula automáticamente las fotos
 * del reporte del incidente a la nueva OT bajo la etapa `REPORTE_INICIAL`.
 *
 * Estrategia principal (sin duplicar archivos físicos):
 * - Envía las rutas originales en `existingFilePaths` para que el gateway guarde
 *   la referencia original (`$/images/incidents/...`) directamente en BD.
 * - Retrocompatibilidad: si el gateway desplegado aún exige `files` (400 legacy),
 *   descarga los blobs y los sube por multipart sin romper el flujo.
 *
 * Clean Architecture & SOLID:
 * - SRP: Orquesta la creación de la OT y la vinculación de evidencias iniciales.
 * - DIP: Depende de abstracciones (`ProcessWorkOrderRepository`, `FileRepository`).
 * - Resiliencia: Un fallo al vincular evidencias no invalida la OT creada.
 */
export class CreateWorkOrderFromIncidentWithEvidenceUseCase {
  private readonly createWorkOrderFromIncident: CreateWorkOrderFromIncidentUseCase;
  private readonly addAttachment: AddWorkOrderAttachmentUseCase;
  private readonly fetchFile: FetchFileWithFallbackUseCase;

  constructor(
    workOrderRepository: ProcessWorkOrderRepository,
    fileRepository: FileRepository
  ) {
    this.createWorkOrderFromIncident = new CreateWorkOrderFromIncidentUseCase(
      workOrderRepository
    );
    this.addAttachment = new AddWorkOrderAttachmentUseCase(workOrderRepository);
    this.fetchFile = new FetchFileWithFallbackUseCase(fileRepository);
  }

  async execute(
    command: CreateWorkOrderFromIncidentWithEvidenceCommand
  ): Promise<CreateWorkOrderFromIncidentWithEvidenceResult> {
    const {
      incidentCode,
      userIdAssignee,
      createdByUserId,
      incidentPhotoPaths = []
    } = command;

    const workOrder = await this.createWorkOrderFromIncident.execute({
      incidentCode,
      userIdAssignee
    });

    const uniquePaths = Array.from(
      new Set(
        incidentPhotoPaths
          .map((path) => (path ?? '').trim())
          .filter((path) => path.length > 0)
      )
    );

    if (uniquePaths.length === 0) {
      return {
        workOrder,
        evidenceUploaded: true,
        attachedCount: 0,
        failedCount: 0
      };
    }

    if (!workOrder?.workOrderId) {
      return {
        workOrder,
        evidenceUploaded: false,
        attachedCount: 0,
        failedCount: uniquePaths.length,
        evidenceError:
          'No se obtuvo el ID de la orden para adjuntar las fotos del incidente.'
      };
    }

    const effectiveUserId =
      createdByUserId?.trim() || workOrder.createdByUserId || '';

    // 1. Camino óptimo: registrar los paths originales en BD sin duplicar el archivo físico
    try {
      let attachedCount = 0;
      for (let i = 0; i < uniquePaths.length; i += MAX_REFERENCES_PER_BATCH) {
        const batch = uniquePaths.slice(i, i + MAX_REFERENCES_PER_BATCH);
        await this.addAttachment.execute({
          workOrderId: workOrder.workOrderId,
          createdByUserId: effectiveUserId,
          existingFilePaths: batch,
          evidenceStageCode: EVIDENCE_STAGES.INITIAL_REPORT
        });
        attachedCount += batch.length;
      }

      return {
        workOrder,
        evidenceUploaded: true,
        attachedCount,
        failedCount: 0
      };
    } catch (error) {
      if (!isLegacyMissingFilesRejection(error)) {
        return {
          workOrder,
          evidenceUploaded: false,
          attachedCount: 0,
          failedCount: uniquePaths.length,
          evidenceError:
            error instanceof Error
              ? error.message
              : 'Error al vincular las fotos del incidente a la OT.'
        };
      }
    }

    // 2. Fallback retrocompatible si el gateway aún no soporta `existingFilePaths`
    return this.uploadPhysicalFallback(
      workOrder,
      effectiveUserId,
      uniquePaths
    );
  }

  private async uploadPhysicalFallback(
    workOrder: ProcessWorkOrderResponse,
    effectiveUserId: string,
    uniquePaths: string[]
  ): Promise<CreateWorkOrderFromIncidentWithEvidenceResult> {
    const fetchResults = await Promise.allSettled(
      uniquePaths.map((photoPath) =>
        this.fetchFile.fetchAsFile(photoPath, 'incidents', ['work_orders'])
      )
    );

    const filesToUpload: File[] = [];
    let failedCount = 0;

    for (const outcome of fetchResults) {
      if (outcome.status === 'fulfilled') {
        filesToUpload.push(outcome.value);
      } else {
        failedCount += 1;
      }
    }

    if (filesToUpload.length === 0) {
      return {
        workOrder,
        evidenceUploaded: false,
        attachedCount: 0,
        failedCount,
        evidenceError:
          'No se pudieron recuperar las fotos del incidente para adjuntarlas a la OT.'
      };
    }

    let attachedCount = 0;
    let uploadErrorMessage: string | undefined;

    for (
      let i = 0;
      i < filesToUpload.length;
      i += MAX_FILES_PER_ATTACHMENT_BATCH
    ) {
      const batch = filesToUpload.slice(i, i + MAX_FILES_PER_ATTACHMENT_BATCH);
      try {
        await this.addAttachment.execute({
          workOrderId: workOrder.workOrderId,
          createdByUserId: effectiveUserId,
          files: batch,
          evidenceStageCode: EVIDENCE_STAGES.INITIAL_REPORT
        });
        attachedCount += batch.length;
      } catch (error) {
        failedCount += batch.length;
        uploadErrorMessage =
          error instanceof Error
            ? error.message
            : 'Error al adjuntar las fotos del incidente a la OT.';
      }
    }

    const evidenceUploaded = failedCount === 0 && !uploadErrorMessage;
    return {
      workOrder,
      evidenceUploaded,
      attachedCount,
      failedCount,
      evidenceError:
        uploadErrorMessage ??
        (failedCount > 0
          ? `${failedCount} foto(s) del incidente no pudieron adjuntarse a la OT.`
          : undefined)
    };
  }
}
