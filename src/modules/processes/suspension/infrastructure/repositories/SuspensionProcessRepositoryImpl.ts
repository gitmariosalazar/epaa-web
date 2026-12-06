import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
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
import {
  isHttpNotFoundError,
  mapRawSuspensionConnectionOption,
  type RawSuspensionConnectionLookupItem,
} from '../mappers/suspension-connection-lookup.mapper';

interface DirectAttachmentInput {
  file?: File | null;
  documentTypeCode?: string;
  files?: File[];
  documentTypeCodes?: string[];
}

function resolvePrimaryAttachment(
  dto: DirectAttachmentInput,
  preferredCodes: readonly string[] = [],
): { file: File; documentTypeCode?: string } | null {
  if (dto.file) {
    return {
      file: dto.file,
      documentTypeCode: dto.documentTypeCode?.trim() || undefined,
    };
  }
  if (!dto.files || dto.files.length === 0) return null;

  const codes = dto.documentTypeCodes ?? [];
  for (const preferred of preferredCodes) {
    const idx = codes.findIndex(
      (code) => code.trim().toUpperCase() === preferred.toUpperCase(),
    );
    if (idx >= 0 && dto.files[idx]) {
      return {
        file: dto.files[idx],
        documentTypeCode: codes[idx]?.trim() || preferred,
      };
    }
  }

  return {
    file: dto.files[0],
    documentTypeCode:
      codes[0]?.trim() || dto.documentTypeCode?.trim() || undefined,
  };
}

/**
 * SuspensionProcessRepositoryImpl — Implementación HTTP (Capa de Infraestructura) para empleados.
 * Zero `any`.
 */
export class SuspensionProcessRepositoryImpl
  implements SuspensionProcessRepository
{
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getRequirements(): Promise<SuspensionRequirementResponseDto[]> {
    const response = await this.client.get<
      ApiResponse<SuspensionRequirementResponseDto[]>
    >('/suspension-process/requirements');
    return response.data?.data ?? [];
  }

  async submitRequest(
    dto: SubmitSuspensionRequestDto,
  ): Promise<SubmitSuspensionResponseDto> {
    const formData = new FormData();
    formData.append('connectionId', dto.connectionId.trim());
    formData.append('suspensionType', dto.suspensionType);
    formData.append('reason', dto.reason.trim());
    formData.append('personType', dto.personType ?? 'NATURAL');
    formData.append('channelCode', dto.channelCode ?? 'VENTANILLA_PRESENCIAL');

    if (dto.address?.trim()) formData.append('address', dto.address.trim());
    if (dto.cadastralKey?.trim()) {
      formData.append('cadastralKey', dto.cadastralKey.trim());
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }
    if (dto.documentTypeCodes?.length) {
      formData.append('documentTypeCodes', dto.documentTypeCodes.join(','));
    }
    if (dto.existingDocumentIds?.length) {
      formData.append('existingDocumentIds', dto.existingDocumentIds.join(','));
    }
    if (dto.additionalData && Object.keys(dto.additionalData).length > 0) {
      formData.append('additionalData', JSON.stringify(dto.additionalData));
    }
    if (dto.files?.length) {
      dto.files.forEach((file) => {
        formData.append('files', file);
      });
    }

    const response = await this.client.post<
      ApiResponse<SubmitSuspensionResponseDto>
    >('/suspension-process/requests/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  }

  async validateDocuments(
    requestId: string,
    dto: ValidateSuspensionDocumentsRequestDto,
  ): Promise<ValidateSuspensionDocumentsResponseDto> {
    const response = await this.client.patch<
      ApiResponse<ValidateSuspensionDocumentsResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/validate-documents`,
      dto,
    );
    return response.data.data;
  }

  async resubmitDocuments(
    requestId: string,
    dto: ResubmitSuspensionDocumentsRequestDto,
  ): Promise<ResubmitSuspensionDocumentsResponseDto> {
    const formData = new FormData();
    const replacedIds = dto.items.map((item) =>
      item.replacedDocumentId ? item.replacedDocumentId.trim() : 'NONE',
    );
    const typeCodes = dto.items.map((item) => item.documentTypeCode.trim());
    formData.append('replacedDocumentIds', replacedIds.join(','));
    formData.append('documentTypeCodes', typeCodes.join(','));
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }
    dto.items.forEach((item) => {
      formData.append('files', item.file);
    });

    const response = await this.client.post<
      ApiResponse<ResubmitSuspensionDocumentsResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/resubmit-documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  }

  async uploadPaymentReceipt(
    requestId: string,
    dto: UploadSuspensionPaymentReceiptRequestDto,
  ): Promise<UploadSuspensionPaymentReceiptResponseDto> {
    const formData = new FormData();
    formData.append('file', dto.file);
    if (dto.paymentReference?.trim()) {
      formData.append('paymentReference', dto.paymentReference.trim());
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }

    const response = await this.client.post<
      ApiResponse<UploadSuspensionPaymentReceiptResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/payment-receipt`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  }

  async validatePaymentReceipt(
    requestId: string,
    dto: ValidateSuspensionPaymentReceiptRequestDto,
  ): Promise<ValidateSuspensionPaymentReceiptResponseDto> {
    const response = await this.client.patch<
      ApiResponse<ValidateSuspensionPaymentReceiptResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/validate-payment-receipt`,
      dto,
    );
    return response.data.data;
  }

  async issueCutOrder(
    requestId: string,
    dto: IssueSuspensionCutOrderRequestDto,
  ): Promise<IssueSuspensionCutOrderResponseDto> {
    const response = await this.client.post<
      ApiResponse<IssueSuspensionCutOrderResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/issue-cut-order`,
      dto,
    );
    return response.data.data;
  }

  async findAvailableTechnicians(): Promise<SuspensionTechnicianOptionDto[]> {
    const response = await this.client.get<unknown>(
      '/user-employee-gateway/find-technicians?type=INSTALADOR',
    );
    const body = response.data;
    const rawList: unknown =
      typeof body === 'object' &&
      body !== null &&
      'data' in body &&
      Array.isArray((body as { data?: unknown }).data)
        ? (body as { data: unknown[] }).data
        : Array.isArray(body)
          ? body
          : [];

    if (!Array.isArray(rawList)) return [];

    const readStr = (
      record: Record<string, unknown>,
      ...keys: string[]
    ): string => {
      for (const key of keys) {
        const val = record[key];
        if (typeof val === 'string' && val.trim().length > 0) {
          return val.trim();
        }
      }
      return '';
    };

    const options: SuspensionTechnicianOptionDto[] = [];
    for (const item of rawList) {
      if (typeof item !== 'object' || item === null) continue;
      const rec = item as Record<string, unknown>;
      const id = readStr(
        rec,
        'userId',
        'user_id',
        'employeeId',
        'employee_id',
        'id',
      );
      if (!id) continue;
      const firstName = readStr(rec, 'firstName', 'first_name', 'nombres');
      const lastName = readStr(rec, 'lastName', 'last_name', 'apellidos');
      const fullName =
        readStr(rec, 'fullName', 'full_name') ||
        `${firstName} ${lastName}`.trim() ||
        id;
      options.push({ id, fullName });
    }
    return options;
  }

  async uploadFieldEvidence(
    requestId: string,
    dto: UploadSuspensionFieldEvidenceRequestDto,
  ): Promise<UploadSuspensionFieldEvidenceResponseDto> {
    const formData = new FormData();
    formData.append('file', dto.file);
    if (dto.sealNumber?.trim()) {
      formData.append('sealNumber', dto.sealNumber.trim());
    }
    if (dto.cutoffReading !== undefined && dto.cutoffReading !== null) {
      formData.append('cutoffReading', String(dto.cutoffReading));
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }
    formData.append(
      'markFieldCompleted',
      String(dto.markFieldCompleted !== false),
    );

    const response = await this.client.post<
      ApiResponse<UploadSuspensionFieldEvidenceResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/field-evidence`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  }

  async advanceStatus(
    requestId: string,
    dto: AdvanceSuspensionStatusRequestDto,
  ): Promise<AdvanceSuspensionStatusResponseDto> {
    const response = await this.client.patch<
      ApiResponse<AdvanceSuspensionStatusResponseDto>
    >(
      `/suspension-process/requests/${encodeURIComponent(requestId)}/status`,
      dto,
    );
    return response.data.data;
  }

  async executeDirectSuspension(
    dto: ExecuteDirectSuspensionRequestDto,
  ): Promise<SuspensionHistoryEntryResponseDto> {
    const encoded = encodeURIComponent(dto.connectionId.trim());
    const primaryAttachment = resolvePrimaryAttachment(dto, [
      'EVIDENCIA_SUSPENSION',
      'FORMULARIO_SUSPENSION_SERVICIO',
    ]);

    if (primaryAttachment) {
      const formData = new FormData();
      formData.append('suspensionType', dto.suspensionType);
      formData.append('reason', dto.reason.trim());
      if (dto.procedureNumber?.trim()) {
        formData.append('procedureNumber', dto.procedureNumber.trim());
      }
      if (dto.observations?.trim()) {
        formData.append('observations', dto.observations.trim());
      }
      if (dto.effectiveDate?.trim()) {
        formData.append('effectiveDate', dto.effectiveDate.trim());
      }
      if (primaryAttachment.documentTypeCode) {
        formData.append('documentTypeCode', primaryAttachment.documentTypeCode);
      }
      formData.append('file', primaryAttachment.file);

      const response = await this.client.post<
        ApiResponse<SuspensionHistoryEntryResponseDto>
      >(`/suspension-process/connections/${encoded}/suspend`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data;
    }

    const response = await this.client.post<
      ApiResponse<SuspensionHistoryEntryResponseDto>
    >(`/suspension-process/connections/${encoded}/suspend`, {
      suspensionType: dto.suspensionType,
      reason: dto.reason.trim(),
      procedureNumber: dto.procedureNumber?.trim() || undefined,
      observations: dto.observations?.trim() || undefined,
      requestId: dto.requestId?.trim() || undefined,
      documentId: dto.documentId?.trim() || undefined,
      effectiveDate: dto.effectiveDate?.trim() || undefined,
    });
    return response.data.data;
  }

  async getConnectionStatus(
    connectionId: string,
  ): Promise<SuspensionConnectionStatusResponseDto> {
    const response = await this.client.get<
      ApiResponse<SuspensionConnectionStatusResponseDto>
    >(
      `/suspension-process/connections/${encodeURIComponent(connectionId.trim())}/status`,
    );
    return response.data.data;
  }

  async findConnectionsByQuery(
    query: string,
  ): Promise<SuspensionConnectionOptionDto[]> {
    const normalized = query.trim();
    if (!normalized) return [];
    try {
      const response = await this.client.get<
        ApiResponse<RawSuspensionConnectionLookupItem[]>
      >(
        `/connections/find-connection-by-cadastral-key-or-card-id/${encodeURIComponent(normalized)}`,
        { params: { limit: 100, offset: 0 } },
      );
      const rawItems = response.data?.data ?? [];
      return rawItems.map(mapRawSuspensionConnectionOption);
    } catch (error: unknown) {
      if (isHttpNotFoundError(error)) return [];
      throw error;
    }
  }

  async listRequests(
    query: ListSuspensionRequestsQueryDto = {},
  ): Promise<PaginatedSuspensionRequestsResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.status) params['status'] = query.status;
    if (query.suspensionType) params['suspensionType'] = query.suspensionType;
    if (query.connectionId?.trim()) {
      params['connectionId'] = query.connectionId.trim();
    }
    if (query.clientId?.trim()) params['clientId'] = query.clientId.trim();
    if (query.analystId?.trim()) params['analystId'] = query.analystId.trim();
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedSuspensionRequestsResponseDto>
    >('/suspension-process/requests', { params });

    return (
      response.data?.data ?? {
        items: [],
        total: 0,
        limit: query.limit ?? 20,
        offset: query.offset ?? 0,
      }
    );
  }

  async getRequestDetail(
    requestId: string,
  ): Promise<SuspensionRequestResponseDto> {
    const response = await this.client.get<
      ApiResponse<SuspensionRequestResponseDto>
    >(`/suspension-process/requests/${encodeURIComponent(requestId)}`);
    return response.data.data;
  }

  async getSuspensionHistory(
    query: ListSuspensionHistoryQueryDto = {},
  ): Promise<PaginatedSuspensionHistoryResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.connectionId?.trim()) {
      params['connectionId'] = query.connectionId.trim();
    }
    if (query.clientId?.trim()) params['clientId'] = query.clientId.trim();
    if (query.suspensionType) params['suspensionType'] = query.suspensionType;
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedSuspensionHistoryResponseDto>
    >('/suspension-process/history', { params });

    return (
      response.data?.data ?? {
        items: [],
        total: 0,
        limit: query.limit ?? 20,
        offset: query.offset ?? 0,
      }
    );
  }

  async getHistoryByConnection(
    connectionId: string,
  ): Promise<SuspensionHistoryEntryResponseDto[]> {
    const response = await this.client.get<
      ApiResponse<SuspensionHistoryEntryResponseDto[]>
    >(
      `/suspension-process/connections/${encodeURIComponent(connectionId.trim())}/history`,
    );
    return response.data?.data ?? [];
  }

  async getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedSuspensionDocumentPreviewDto> {
    const response = await this.client.get<
      ApiResponse<UnifiedSuspensionDocumentPreviewDto>
    >(`/Documents/${encodeURIComponent(documentId)}`);
    return response.data.data;
  }
}
