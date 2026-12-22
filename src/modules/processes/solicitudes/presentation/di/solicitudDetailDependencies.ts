import {
  BulkUpdateConnectionDocumentsUseCase,
  type BulkUpdateConnectionDocumentsInput
} from '../../application/usecases/BulkUpdateConnectionDocumentsUseCase';
import {
  ConfirmPaymentWithOptionalReceiptUseCase,
  type ConfirmPaymentWithOptionalReceiptInput
} from '../../application/usecases/ConfirmPaymentWithOptionalReceiptUseCase';
import {
  GetSolicitudDetailAggregateUseCase,
  type SolicitudDetailAggregate
} from '../../application/usecases/GetSolicitudDetailAggregateUseCase';
import { RejectPaymentUseCase } from '../../application/usecases/RejectPaymentUseCase';
import { StartInspectionUseCase } from '../../application/usecases/StartInspectionUseCase';
import { StartInstallationUseCase } from '../../application/usecases/StartInstallationUseCase';
import { UpdateConnectionDocumentUseCase } from '../../application/usecases/UpdateConnectionDocumentUseCase';
import type {
  RejectPaymentDto,
  StartInspectionDto,
  StartInstallationDto
} from '../../domain/repositories/SolicitudRepository';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';

/**
 * Contrato de casos de uso requeridos por el ViewModel de detalle (Portal Empresarial).
 *
 * DIP: El hook depende de estos contratos abstractos y no de SolicitudRepositoryImpl.
 */
export interface SolicitudDetailUseCases {
  getDetailAggregate: {
    execute(requestNumberOrId: string): Promise<SolicitudDetailAggregate>;
  };
  confirmPaymentWithOptionalReceipt: {
    execute(input: ConfirmPaymentWithOptionalReceiptInput): Promise<void>;
  };
  rejectPayment: {
    execute(dto: RejectPaymentDto): Promise<void>;
  };
  startInspection: {
    execute(dto: StartInspectionDto): Promise<void>;
  };
  startInstallation: {
    execute(dto: StartInstallationDto): Promise<void>;
  };
  updateDocument: {
    execute(
      documentId: string,
      file: File,
      userId: string,
      requestId: string,
      documentTypeId: number
    ): Promise<boolean>;
  };
  bulkUpdateDocuments: {
    execute(input: BulkUpdateConnectionDocumentsInput): Promise<boolean>;
  };
}

/**
 * Composition Root del detalle de solicitud (Portal Empresarial).
 * Instancia un único repositorio compartido para todos los casos de uso.
 */
export const createSolicitudDetailUseCases = (): SolicitudDetailUseCases => {
  const repository = new SolicitudRepositoryImpl();

  return {
    getDetailAggregate: new GetSolicitudDetailAggregateUseCase(repository),
    confirmPaymentWithOptionalReceipt:
      new ConfirmPaymentWithOptionalReceiptUseCase(repository),
    rejectPayment: new RejectPaymentUseCase(repository),
    startInspection: new StartInspectionUseCase(repository),
    startInstallation: new StartInstallationUseCase(repository),
    updateDocument: new UpdateConnectionDocumentUseCase(repository),
    bulkUpdateDocuments: new BulkUpdateConnectionDocumentsUseCase(repository)
  };
};

export const defaultSolicitudDetailUseCases: SolicitudDetailUseCases =
  createSolicitudDetailUseCases();
