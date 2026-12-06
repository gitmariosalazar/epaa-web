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
} from '../dto/suspension-process.dto';

/**
 * Puerto de Repositorio (DIP — Clean Architecture) para el proceso de Suspensión de Servicio.
 */
export interface SuspensionProcessRepository {
  getRequirements(): Promise<SuspensionRequirementResponseDto[]>;

  submitRequest(
    dto: SubmitSuspensionRequestDto,
  ): Promise<SubmitSuspensionResponseDto>;

  validateDocuments(
    requestId: string,
    dto: ValidateSuspensionDocumentsRequestDto,
  ): Promise<ValidateSuspensionDocumentsResponseDto>;

  resubmitDocuments(
    requestId: string,
    dto: ResubmitSuspensionDocumentsRequestDto,
  ): Promise<ResubmitSuspensionDocumentsResponseDto>;

  uploadPaymentReceipt(
    requestId: string,
    dto: UploadSuspensionPaymentReceiptRequestDto,
  ): Promise<UploadSuspensionPaymentReceiptResponseDto>;

  validatePaymentReceipt(
    requestId: string,
    dto: ValidateSuspensionPaymentReceiptRequestDto,
  ): Promise<ValidateSuspensionPaymentReceiptResponseDto>;

  issueCutOrder(
    requestId: string,
    dto: IssueSuspensionCutOrderRequestDto,
  ): Promise<IssueSuspensionCutOrderResponseDto>;

  findAvailableTechnicians(): Promise<SuspensionTechnicianOptionDto[]>;

  uploadFieldEvidence(
    requestId: string,
    dto: UploadSuspensionFieldEvidenceRequestDto,
  ): Promise<UploadSuspensionFieldEvidenceResponseDto>;

  advanceStatus(
    requestId: string,
    dto: AdvanceSuspensionStatusRequestDto,
  ): Promise<AdvanceSuspensionStatusResponseDto>;

  executeDirectSuspension(
    dto: ExecuteDirectSuspensionRequestDto,
  ): Promise<SuspensionHistoryEntryResponseDto>;

  getConnectionStatus(
    connectionId: string,
  ): Promise<SuspensionConnectionStatusResponseDto>;

  findConnectionsByQuery(
    query: string,
  ): Promise<SuspensionConnectionOptionDto[]>;

  listRequests(
    query?: ListSuspensionRequestsQueryDto,
  ): Promise<PaginatedSuspensionRequestsResponseDto>;

  getRequestDetail(requestId: string): Promise<SuspensionRequestResponseDto>;

  getSuspensionHistory(
    query?: ListSuspensionHistoryQueryDto,
  ): Promise<PaginatedSuspensionHistoryResponseDto>;

  getHistoryByConnection(
    connectionId: string,
  ): Promise<SuspensionHistoryEntryResponseDto[]>;

  getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedSuspensionDocumentPreviewDto>;
}
