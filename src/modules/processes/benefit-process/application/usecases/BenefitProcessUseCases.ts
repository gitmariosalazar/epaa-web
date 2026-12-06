import type {
  AdvanceBenefitStatusRequestDto,
  AdvanceBenefitStatusResponseDto,
  BenefitConnectionOptionDto,
  BenefitConnectionStatusResponseDto,
  BenefitRecordResponseDto,
  BenefitRequestResponseDto,
  BenefitRequirementResponseDto,
  BenefitType,
  ExecuteDirectBenefitRequestDto,
  ListBenefitRecordsQueryDto,
  ListBenefitRequestsQueryDto,
  PaginatedBenefitRecordsResponseDto,
  PaginatedBenefitRequestsResponseDto,
  ResubmitBenefitDocumentsRequestDto,
  ResubmitBenefitDocumentsResponseDto,
  RevokeBenefitRequestDto,
  SubmitBenefitRequestDto,
  SubmitBenefitResponseDto,
  UnifiedBenefitDocumentPreviewDto,
  ValidateBenefitDocumentsRequestDto,
  ValidateBenefitDocumentsResponseDto,
} from '../../domain/dto/benefit-process.dto';
import type { BenefitProcessRepository } from '../../domain/repositories/BenefitProcessRepository';

export class GetBenefitRequirementsUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(benefitType?: BenefitType): Promise<BenefitRequirementResponseDto[]> {
    return this.repository.getRequirements(benefitType);
  }
}

export class SubmitBenefitRequestUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(dto: SubmitBenefitRequestDto): Promise<SubmitBenefitResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe indicar la acometida a beneficiar.');
    }
    if (dto.benefitType === 'DISCAPACIDAD') {
      if (!dto.conadisCard?.trim() || dto.conadisCard.trim().length < 3) {
        throw new Error(
          'Debe ingresar el número de Carnet CONADIS o certificado MSP.',
        );
      }
      if (
        dto.disabilityPercentage === undefined ||
        dto.disabilityPercentage === null ||
        !Number.isFinite(dto.disabilityPercentage) ||
        dto.disabilityPercentage < 1 ||
        dto.disabilityPercentage > 100
      ) {
        throw new Error(
          'El porcentaje de discapacidad debe estar entre 1% y 100%.',
        );
      }
    }
    return this.repository.submitRequest(dto);
  }
}

export class ValidateBenefitDocumentsUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: ValidateBenefitDocumentsRequestDto,
  ): Promise<ValidateBenefitDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.decisions.length) {
      throw new Error('Debe registrar al menos una decisión de validación.');
    }
    return this.repository.validateDocuments(requestId.trim(), dto);
  }
}

export class ResubmitBenefitDocumentsUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: ResubmitBenefitDocumentsRequestDto,
  ): Promise<ResubmitBenefitDocumentsResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.items.length) {
      throw new Error('Debe adjuntar al menos un archivo corregido.');
    }
    return this.repository.resubmitDocuments(requestId.trim(), dto);
  }
}

export class AdvanceBenefitStatusUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    requestId: string,
    dto: AdvanceBenefitStatusRequestDto,
  ): Promise<AdvanceBenefitStatusResponseDto> {
    if (!requestId.trim()) {
      throw new Error('requestId es obligatorio.');
    }
    if (!dto.comment.trim()) {
      throw new Error('Debe ingresar un comentario de auditoría.');
    }
    return this.repository.advanceStatus(requestId.trim(), dto);
  }
}

export class ExecuteDirectBenefitUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    dto: ExecuteDirectBenefitRequestDto,
  ): Promise<BenefitRecordResponseDto> {
    if (!dto.connectionId.trim()) {
      throw new Error('Debe indicar el código de acometida.');
    }
    if (dto.benefitType === 'DISCAPACIDAD') {
      if (!dto.conadisCard?.trim() || dto.conadisCard.trim().length < 3) {
        throw new Error(
          'Para Discapacidad debe ingresar el número de Carnet CONADIS / MSP.',
        );
      }
      if (
        dto.disabilityPercentage === undefined ||
        dto.disabilityPercentage === null ||
        !Number.isFinite(dto.disabilityPercentage) ||
        dto.disabilityPercentage < 1 ||
        dto.disabilityPercentage > 100
      ) {
        throw new Error(
          'El porcentaje de discapacidad debe estar entre 1% y 100%.',
        );
      }
    }
    return this.repository.executeDirectBenefit(dto);
  }
}

export class RevokeBenefitUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    benefitId: string,
    dto: RevokeBenefitRequestDto,
  ): Promise<BenefitRecordResponseDto> {
    if (!benefitId.trim()) {
      throw new Error('benefitId es obligatorio.');
    }
    if (!dto.terminationReason.trim() || dto.terminationReason.trim().length < 3) {
      throw new Error('Debe indicar el motivo de revocación (mínimo 3 caracteres).');
    }
    return this.repository.revokeBenefit(benefitId.trim(), dto);
  }
}

export class GetConnectionBenefitStatusUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(connectionId: string): Promise<BenefitConnectionStatusResponseDto> {
    const cleaned = connectionId.trim();
    if (!cleaned) {
      throw new Error('Ingrese el código de acometida o clave catastral.');
    }
    return this.repository.getConnectionStatus(cleaned);
  }
}

export class FindConnectionsForBenefitUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(query: string): Promise<BenefitConnectionOptionDto[]> {
    const cleaned = query.trim();
    if (!cleaned) return Promise.resolve([]);
    return this.repository.findConnectionsByQuery(cleaned);
  }
}

export class ListBenefitRequestsUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    query?: ListBenefitRequestsQueryDto,
  ): Promise<PaginatedBenefitRequestsResponseDto> {
    return this.repository.listRequests(query);
  }
}

export class GetBenefitRequestDetailUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(requestId: string): Promise<BenefitRequestResponseDto> {
    return this.repository.getRequestDetail(requestId.trim());
  }
}

export class ListBenefitRecordsUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(
    query?: ListBenefitRecordsQueryDto,
  ): Promise<PaginatedBenefitRecordsResponseDto> {
    return this.repository.listRecords(query);
  }
}

export class GetBenefitRecordsByConnectionUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(connectionId: string): Promise<BenefitRecordResponseDto[]> {
    return this.repository.getRecordsByConnection(connectionId.trim());
  }
}

export class GetBenefitDocumentPreviewUseCase {
  private readonly repository: BenefitProcessRepository;
  constructor(repository: BenefitProcessRepository) {
    this.repository = repository;
  }
  execute(documentId: string): Promise<UnifiedBenefitDocumentPreviewDto> {
    return this.repository.getUnifiedDocumentPreview(documentId.trim());
  }
}
