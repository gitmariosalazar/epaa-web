import type {
  AdvanceSuspensionStatusRequestDto,
  AdvanceSuspensionStatusResponseDto,
  ExecuteDirectSuspensionRequestDto,
  IssueSuspensionCutOrderRequestDto,
  IssueSuspensionCutOrderResponseDto,
  ListSuspensionHistoryQueryDto,
  ListSuspensionRequestsQueryDto,
  PaginatedSuspensionHistoryResponseDto,
  PaginatedSuspensionRequestsResponseDto,
  ResubmitSuspensionDocumentsRequestDto,
  ResubmitSuspensionDocumentsResponseDto,
  SubmitSuspensionRequestDto,
  SubmitSuspensionResponseDto,
  SuspensionConnectionOptionDto,
  SuspensionConnectionStatusResponseDto,
  SuspensionHistoryEntryResponseDto,
  SuspensionRequestResponseDto,
  SuspensionRequirementResponseDto,
  SuspensionTechnicianOptionDto,
  UnifiedSuspensionDocumentPreviewDto,
  UploadSuspensionFieldEvidenceRequestDto,
  UploadSuspensionFieldEvidenceResponseDto,
  UploadSuspensionPaymentReceiptRequestDto,
  UploadSuspensionPaymentReceiptResponseDto,
  ValidateSuspensionDocumentsRequestDto,
  ValidateSuspensionDocumentsResponseDto,
  ValidateSuspensionPaymentReceiptRequestDto,
  ValidateSuspensionPaymentReceiptResponseDto,
} from '../../domain/dto/suspension-process.dto';
import type { SuspensionProcessRepository } from '../../domain/repositories/SuspensionProcessRepository';

export class GetSuspensionProcessRequirementsUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(): Promise<SuspensionRequirementResponseDto[]> {
    return this.repository.getRequirements();
  }
}

export class SubmitSuspensionRequestUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    dto: SubmitSuspensionRequestDto,
  ): Promise<SubmitSuspensionResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe indicar la acometida a suspender.');
    }
    if (!dto.reason.trim() || dto.reason.trim().length < 5) {
      throw new Error('Debe ingresar un motivo detallado (mínimo 5 caracteres).');
    }
    return this.repository.submitRequest(dto);
  }
}

export class ValidateSuspensionDocumentsUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: ValidateSuspensionDocumentsRequestDto,
  ): Promise<ValidateSuspensionDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.decisions.length) {
      throw new Error('Debe registrar al menos una decisión de validación.');
    }
    return this.repository.validateDocuments(requestId.trim(), dto);
  }
}

export class ResubmitSuspensionDocumentsUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: ResubmitSuspensionDocumentsRequestDto,
  ): Promise<ResubmitSuspensionDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.items.length) {
      throw new Error('Debe adjuntar al menos un archivo corregido.');
    }
    return this.repository.resubmitDocuments(requestId.trim(), dto);
  }
}

export class UploadSuspensionPaymentReceiptUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: UploadSuspensionPaymentReceiptRequestDto,
  ): Promise<UploadSuspensionPaymentReceiptResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.file) {
      throw new Error('Debe seleccionar el archivo del comprobante de tasa.');
    }
    return this.repository.uploadPaymentReceipt(requestId.trim(), dto);
  }
}

export class ValidateSuspensionPaymentReceiptUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: ValidateSuspensionPaymentReceiptRequestDto,
  ): Promise<ValidateSuspensionPaymentReceiptResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (dto.decision === 'RECHAZADO' && !dto.observation?.trim()) {
      throw new Error(
        'Debe ingresar el motivo del rechazo del comprobante de pago.',
      );
    }
    return this.repository.validatePaymentReceipt(requestId.trim(), dto);
  }
}

export class IssueSuspensionCutOrderUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: IssueSuspensionCutOrderRequestDto,
  ): Promise<IssueSuspensionCutOrderResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (
      dto.priorityId !== undefined &&
      (!Number.isInteger(dto.priorityId) ||
        dto.priorityId < 1 ||
        dto.priorityId > 5)
    ) {
      throw new Error(
        'La prioridad debe ser un valor entero entre 1 (Emergencia) y 5 (Baja).',
      );
    }
    return this.repository.issueCutOrder(requestId.trim(), dto);
  }
}

export class FindSuspensionTechniciansUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(): Promise<SuspensionTechnicianOptionDto[]> {
    return this.repository.findAvailableTechnicians();
  }
}

export class UploadSuspensionFieldEvidenceUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: UploadSuspensionFieldEvidenceRequestDto,
  ): Promise<UploadSuspensionFieldEvidenceResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.file) {
      throw new Error(
        'Debe seleccionar el acta o fotografía de suspensión en campo.',
      );
    }
    return this.repository.uploadFieldEvidence(requestId.trim(), dto);
  }
}

export class AdvanceSuspensionStatusUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: AdvanceSuspensionStatusRequestDto,
  ): Promise<AdvanceSuspensionStatusResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.comment.trim()) {
      throw new Error('Debe ingresar un comentario de auditoría.');
    }
    return this.repository.advanceStatus(requestId.trim(), dto);
  }
}

export class ExecuteDirectSuspensionUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    dto: ExecuteDirectSuspensionRequestDto,
  ): Promise<SuspensionHistoryEntryResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe indicar el código de acometida.');
    }
    if (!dto.reason.trim() || dto.reason.trim().length < 5) {
      throw new Error('Debe ingresar un motivo detallado (mínimo 5 caracteres).');
    }
    return this.repository.executeDirectSuspension(dto);
  }
}

export class GetConnectionSuspensionStatusUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(connectionId: string): Promise<SuspensionConnectionStatusResponseDto> {
    const cleaned = connectionId.trim();
    if (!cleaned) {
      throw new Error('Ingrese el código de acometida o clave catastral.');
    }
    return this.repository.getConnectionStatus(cleaned);
  }
}

export class FindConnectionsForSuspensionUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(query: string): Promise<SuspensionConnectionOptionDto[]> {
    const cleaned = query.trim();
    if (!cleaned) return Promise.resolve([]);
    return this.repository.findConnectionsByQuery(cleaned);
  }
}

export class ListSuspensionRequestsUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    query?: ListSuspensionRequestsQueryDto,
  ): Promise<PaginatedSuspensionRequestsResponseDto> {
    return this.repository.listRequests(query);
  }
}

export class GetSuspensionRequestDetailUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(requestId: string): Promise<SuspensionRequestResponseDto> {
    return this.repository.getRequestDetail(requestId.trim());
  }
}

export class GetSuspensionHistoryUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(
    query?: ListSuspensionHistoryQueryDto,
  ): Promise<PaginatedSuspensionHistoryResponseDto> {
    return this.repository.getSuspensionHistory(query);
  }
}

export class GetSuspensionHistoryByConnectionUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(connectionId: string): Promise<SuspensionHistoryEntryResponseDto[]> {
    return this.repository.getHistoryByConnection(connectionId.trim());
  }
}

export class GetSuspensionDocumentPreviewUseCase {
  private readonly repository: SuspensionProcessRepository;
  constructor(repository: SuspensionProcessRepository) {
    this.repository = repository;
  }
  execute(documentId: string): Promise<UnifiedSuspensionDocumentPreviewDto> {
    return this.repository.getUnifiedDocumentPreview(documentId.trim());
  }
}
