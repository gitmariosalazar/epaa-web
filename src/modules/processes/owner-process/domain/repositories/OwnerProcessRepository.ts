import type {
  AdvanceOwnerChangeStatusRequestDto,
  AdvanceOwnerChangeStatusResponseDto,
  CurrentOwnerResponseDto,
  ExecuteDirectOwnerChangeRequestDto,
  ListOwnerChangeRequestsQueryDto,
  OwnerChangeRequestResponseDto,
  OwnerClientLookupResultDto,
  OwnerConnectionOptionDto,
  OwnerHistoryEntryResponseDto,
  OwnerPersonType,
  OwnerRequirementResponseDto,
  PaginatedOwnerChangeRequestsResponseDto,
  PaginatedOwnerHistoryResponseDto,
  ResubmitOwnerChangeDocumentsRequestDto,
  ResubmitOwnerChangeDocumentsResponseDto,
  SubmitOwnerChangeRequestDto,
  SubmitOwnerChangeResponseDto,
  UnifiedDocumentPreviewResponseDto,
  UploadOwnerPaymentReceiptRequestDto,
  UploadOwnerPaymentReceiptResponseDto,
  ValidateOwnerChangeDocumentsRequestDto,
  ValidateOwnerChangeDocumentsResponseDto,
  ValidateOwnerPaymentReceiptRequestDto,
  ValidateOwnerPaymentReceiptResponseDto,
} from '../dto/owner-process.dto';

/**
 * Puerto de Repositorio (DIP — Clean Architecture) para el módulo Cambio de Propietario.
 * Todos los casos de uso dependen únicamente de esta abstracción.
 */
export interface OwnerProcessRepository {
  getRequirements(
    personType?: OwnerPersonType,
  ): Promise<OwnerRequirementResponseDto[]>;

  submitRequest(
    dto: SubmitOwnerChangeRequestDto,
  ): Promise<SubmitOwnerChangeResponseDto>;

  validateDocuments(
    requestId: string,
    dto: ValidateOwnerChangeDocumentsRequestDto,
  ): Promise<ValidateOwnerChangeDocumentsResponseDto>;

  resubmitDocuments(
    requestId: string,
    dto: ResubmitOwnerChangeDocumentsRequestDto,
  ): Promise<ResubmitOwnerChangeDocumentsResponseDto>;

  uploadPaymentReceipt(
    requestId: string,
    dto: UploadOwnerPaymentReceiptRequestDto,
  ): Promise<UploadOwnerPaymentReceiptResponseDto>;

  validatePaymentReceipt(
    requestId: string,
    dto: ValidateOwnerPaymentReceiptRequestDto,
  ): Promise<ValidateOwnerPaymentReceiptResponseDto>;

  listRequests(
    query?: ListOwnerChangeRequestsQueryDto,
  ): Promise<PaginatedOwnerChangeRequestsResponseDto>;

  getRequestDetail(requestId: string): Promise<OwnerChangeRequestResponseDto>;

  advanceStatus(
    requestId: string,
    dto: AdvanceOwnerChangeStatusRequestDto,
  ): Promise<AdvanceOwnerChangeStatusResponseDto>;

  executeDirectChange(
    dto: ExecuteDirectOwnerChangeRequestDto,
  ): Promise<OwnerHistoryEntryResponseDto>;

  getCurrentOwner(connectionId: string): Promise<CurrentOwnerResponseDto>;

  findConnectionsByQuery(query: string): Promise<OwnerConnectionOptionDto[]>;

  getHistoryByConnection(
    connectionId: string,
  ): Promise<OwnerHistoryEntryResponseDto[]>;

  getHistoryByClient(
    clientId: string,
    limit?: number,
    offset?: number,
  ): Promise<PaginatedOwnerHistoryResponseDto>;

  getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedDocumentPreviewResponseDto>;

  lookupClientByIdentification(
    identification: string,
    personType: OwnerPersonType,
  ): Promise<OwnerClientLookupResultDto | null>;
}
