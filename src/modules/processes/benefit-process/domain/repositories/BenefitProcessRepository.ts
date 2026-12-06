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
} from '../dto/benefit-process.dto';

/**
 * Puerto de Repositorio (DIP — Clean Architecture) para el proceso de Beneficios Sociales.
 */
export interface BenefitProcessRepository {
  getRequirements(
    benefitType?: BenefitType,
  ): Promise<BenefitRequirementResponseDto[]>;

  submitRequest(
    dto: SubmitBenefitRequestDto,
  ): Promise<SubmitBenefitResponseDto>;

  validateDocuments(
    requestId: string,
    dto: ValidateBenefitDocumentsRequestDto,
  ): Promise<ValidateBenefitDocumentsResponseDto>;

  resubmitDocuments(
    requestId: string,
    dto: ResubmitBenefitDocumentsRequestDto,
  ): Promise<ResubmitBenefitDocumentsResponseDto>;

  advanceStatus(
    requestId: string,
    dto: AdvanceBenefitStatusRequestDto,
  ): Promise<AdvanceBenefitStatusResponseDto>;

  executeDirectBenefit(
    dto: ExecuteDirectBenefitRequestDto,
  ): Promise<BenefitRecordResponseDto>;

  revokeBenefit(
    benefitId: string,
    dto: RevokeBenefitRequestDto,
  ): Promise<BenefitRecordResponseDto>;

  getConnectionStatus(
    connectionId: string,
  ): Promise<BenefitConnectionStatusResponseDto>;

  findConnectionsByQuery(query: string): Promise<BenefitConnectionOptionDto[]>;

  listRequests(
    query?: ListBenefitRequestsQueryDto,
  ): Promise<PaginatedBenefitRequestsResponseDto>;

  getRequestDetail(requestId: string): Promise<BenefitRequestResponseDto>;

  listRecords(
    query?: ListBenefitRecordsQueryDto,
  ): Promise<PaginatedBenefitRecordsResponseDto>;

  getRecordsByConnection(
    connectionId: string,
  ): Promise<BenefitRecordResponseDto[]>;

  getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedBenefitDocumentPreviewDto>;
}
