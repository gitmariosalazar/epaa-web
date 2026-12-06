import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import { CustomerRepositoryImpl } from '@/modules/customers/infrastructure/repositories/CustomerRepositoryImpl';
import { CompanyRepositoryImpl } from '@/modules/customers/infrastructure/repositories/CompanyRepositoryImpl';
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
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';
import { isOwnerProcessNotFoundError } from '../mappers/owner-process-error.helper';
import {
  isHttpNotFoundError,
  mapRawOwnerConnectionOption,
  type RawOwnerConnectionLookupItem,
} from '../mappers/owner-connection-lookup.mapper';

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
 * OwnerProcessRepositoryImpl — Implementación HTTP contra client-gateway (`/owner-process/*`).
 *
 * Clean Architecture: Únicamente transporte HTTP y serialización FormData/JSON.
 * DIP: Implementa el puerto `OwnerProcessRepository` e inyecta `HttpClientInterface`.
 * Tipado estricto: Zero `any`.
 */
export class OwnerProcessRepositoryImpl implements OwnerProcessRepository {
  private readonly client: HttpClientInterface;
  private readonly customerRepo: CustomerRepositoryImpl;
  private readonly companyRepo: CompanyRepositoryImpl;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
    this.customerRepo = new CustomerRepositoryImpl(client);
    this.companyRepo = new CompanyRepositoryImpl(client);
  }

  async getRequirements(
    personType?: OwnerPersonType,
  ): Promise<OwnerRequirementResponseDto[]> {
    const params: Record<string, string> = {};
    if (personType) {
      params['personType'] = personType;
    }
    const response = await this.client.get<
      ApiResponse<OwnerRequirementResponseDto[]>
    >('/owner-process/requirements', { params });
    return response.data?.data ?? [];
  }

  async submitRequest(
    dto: SubmitOwnerChangeRequestDto,
  ): Promise<SubmitOwnerChangeResponseDto> {
    const formData = new FormData();
    formData.append('connectionId', dto.connectionId.trim());
    formData.append('newClientId', dto.newClientId.trim());
    formData.append('personType', dto.personType);

    if (dto.address?.trim()) {
      formData.append('address', dto.address.trim());
    }
    if (dto.cadastralKey?.trim()) {
      formData.append('cadastralKey', dto.cadastralKey.trim());
    }
    if (dto.channelCode) {
      formData.append('channelCode', dto.channelCode);
    }
    if (dto.supportDocument?.trim()) {
      formData.append('supportDocument', dto.supportDocument.trim());
    }
    if (dto.cutoffReading !== undefined && dto.cutoffReading !== null) {
      formData.append('cutoffReading', String(dto.cutoffReading));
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
      ApiResponse<SubmitOwnerChangeResponseDto>
    >('/owner-process/requests/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  }

  async validateDocuments(
    requestId: string,
    dto: ValidateOwnerChangeDocumentsRequestDto,
  ): Promise<ValidateOwnerChangeDocumentsResponseDto> {
    const response = await this.client.patch<
      ApiResponse<ValidateOwnerChangeDocumentsResponseDto>
    >(`/owner-process/requests/${encodeURIComponent(requestId)}/validate-documents`, dto);
    return response.data.data;
  }

  async resubmitDocuments(
    requestId: string,
    dto: ResubmitOwnerChangeDocumentsRequestDto,
  ): Promise<ResubmitOwnerChangeDocumentsResponseDto> {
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
      ApiResponse<ResubmitOwnerChangeDocumentsResponseDto>
    >(
      `/owner-process/requests/${encodeURIComponent(requestId)}/resubmit-documents`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return response.data.data;
  }

  async uploadPaymentReceipt(
    requestId: string,
    dto: UploadOwnerPaymentReceiptRequestDto,
  ): Promise<UploadOwnerPaymentReceiptResponseDto> {
    const formData = new FormData();
    formData.append('file', dto.file);
    if (dto.paymentReference?.trim()) {
      formData.append('paymentReference', dto.paymentReference.trim());
    }
    if (dto.observation?.trim()) {
      formData.append('observation', dto.observation.trim());
    }

    const response = await this.client.post<
      ApiResponse<UploadOwnerPaymentReceiptResponseDto>
    >(
      `/owner-process/requests/${encodeURIComponent(requestId)}/payment-receipt`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
    return response.data.data;
  }

  async validatePaymentReceipt(
    requestId: string,
    dto: ValidateOwnerPaymentReceiptRequestDto,
  ): Promise<ValidateOwnerPaymentReceiptResponseDto> {
    const response = await this.client.patch<
      ApiResponse<ValidateOwnerPaymentReceiptResponseDto>
    >(
      `/owner-process/requests/${encodeURIComponent(requestId)}/validate-payment-receipt`,
      dto,
    );
    return response.data.data;
  }

  async listRequests(
    query: ListOwnerChangeRequestsQueryDto = {},
  ): Promise<PaginatedOwnerChangeRequestsResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.status) params['status'] = query.status;
    if (query.connectionId?.trim()) {
      params['connectionId'] = query.connectionId.trim();
    }
    if (query.clientId?.trim()) params['clientId'] = query.clientId.trim();
    if (query.analystId?.trim()) params['analystId'] = query.analystId.trim();
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedOwnerChangeRequestsResponseDto>
    >('/owner-process/requests', { params });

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
  ): Promise<OwnerChangeRequestResponseDto> {
    const response = await this.client.get<
      ApiResponse<OwnerChangeRequestResponseDto>
    >(`/owner-process/requests/${encodeURIComponent(requestId)}`);
    return response.data.data;
  }

  async advanceStatus(
    requestId: string,
    dto: AdvanceOwnerChangeStatusRequestDto,
  ): Promise<AdvanceOwnerChangeStatusResponseDto> {
    const response = await this.client.patch<
      ApiResponse<AdvanceOwnerChangeStatusResponseDto>
    >(`/owner-process/requests/${encodeURIComponent(requestId)}/status`, dto);
    return response.data.data;
  }

  async executeDirectChange(
    dto: ExecuteDirectOwnerChangeRequestDto,
  ): Promise<OwnerHistoryEntryResponseDto> {
    const encodedConnectionId = encodeURIComponent(dto.connectionId.trim());
    const primaryAttachment = resolvePrimaryAttachment(dto, [
      'ESCRITURA_PROPIEDAD',
    ]);

    if (primaryAttachment) {
      const formData = new FormData();
      formData.append('newClientId', dto.newClientId.trim());
      if (dto.procedureNumber?.trim()) {
        formData.append('procedureNumber', dto.procedureNumber.trim());
      }
      if (dto.supportDocument?.trim()) {
        formData.append('supportDocument', dto.supportDocument.trim());
      }
      if (dto.cutoffReading !== undefined && dto.cutoffReading !== null) {
        formData.append('cutoffReading', String(dto.cutoffReading));
      }
      if (dto.observation?.trim()) {
        formData.append('observation', dto.observation.trim());
      }
      if (dto.requestId?.trim()) {
        formData.append('requestId', dto.requestId.trim());
      }
      if (primaryAttachment.documentTypeCode) {
        formData.append('documentTypeCode', primaryAttachment.documentTypeCode);
      }
      formData.append('file', primaryAttachment.file);

      const response = await this.client.post<
        ApiResponse<OwnerHistoryEntryResponseDto>
      >(`/owner-process/connections/${encodedConnectionId}/change-owner`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data;
    }

    const jsonPayload: Record<string, unknown> = {
      newClientId: dto.newClientId.trim(),
    };
    if (dto.procedureNumber?.trim()) {
      jsonPayload['procedureNumber'] = dto.procedureNumber.trim();
    }
    if (dto.supportDocument?.trim()) {
      jsonPayload['supportDocument'] = dto.supportDocument.trim();
    }
    if (dto.cutoffReading !== undefined && dto.cutoffReading !== null) {
      jsonPayload['cutoffReading'] = dto.cutoffReading;
    }
    if (dto.observation?.trim()) {
      jsonPayload['observation'] = dto.observation.trim();
    }
    if (dto.documentId?.trim()) {
      jsonPayload['documentId'] = dto.documentId.trim();
    }
    if (dto.requestId?.trim()) {
      jsonPayload['requestId'] = dto.requestId.trim();
    }

    const response = await this.client.post<
      ApiResponse<OwnerHistoryEntryResponseDto>
    >(`/owner-process/connections/${encodedConnectionId}/change-owner`, jsonPayload);
    return response.data.data;
  }

  async getCurrentOwner(connectionId: string): Promise<CurrentOwnerResponseDto> {
    const response = await this.client.get<
      ApiResponse<CurrentOwnerResponseDto>
    >(
      `/owner-process/connections/${encodeURIComponent(connectionId)}/current-owner`,
    );
    return response.data.data;
  }

  async findConnectionsByQuery(
    query: string,
  ): Promise<OwnerConnectionOptionDto[]> {
    const normalized = query.trim();
    if (!normalized) return [];
    try {
      const response = await this.client.get<
        ApiResponse<RawOwnerConnectionLookupItem[]>
      >(
        `/connections/find-connection-by-cadastral-key-or-card-id/${encodeURIComponent(normalized)}`,
        { params: { limit: 100, offset: 0 } },
      );
      const rawItems = response.data?.data ?? [];
      return rawItems.map(mapRawOwnerConnectionOption);
    } catch (error: unknown) {
      if (isHttpNotFoundError(error) || isOwnerProcessNotFoundError(error)) {
        return [];
      }
      throw error;
    }
  }

  async getHistoryByConnection(
    connectionId: string,
  ): Promise<OwnerHistoryEntryResponseDto[]> {
    try {
      const response = await this.client.get<
        ApiResponse<OwnerHistoryEntryResponseDto[]>
      >(
        `/owner-process/connections/${encodeURIComponent(connectionId)}/history`,
      );
      return response.data?.data ?? [];
    } catch (error: unknown) {
      if (isOwnerProcessNotFoundError(error)) return [];
      throw error;
    }
  }

  async getHistoryByClient(
    clientId: string,
    limit = 20,
    offset = 0,
  ): Promise<PaginatedOwnerHistoryResponseDto> {
    const response = await this.client.get<
      ApiResponse<PaginatedOwnerHistoryResponseDto>
    >(`/owner-process/clients/${encodeURIComponent(clientId)}/history`, {
      params: { limit, offset },
    });
    return (
      response.data?.data ?? {
        items: [],
        total: 0,
        limit,
        offset,
      }
    );
  }

  async getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedDocumentPreviewResponseDto> {
    const response = await this.client.get<
      ApiResponse<UnifiedDocumentPreviewResponseDto>
    >(`/Documents/${encodeURIComponent(documentId)}`);
    return response.data.data;
  }

  async lookupClientByIdentification(
    identification: string,
    personType: OwnerPersonType,
  ): Promise<OwnerClientLookupResultDto | null> {
    const id = identification.trim();
    if (!id) return null;

    if (personType === 'JURIDICA') {
      try {
        const company = await this.companyRepo.getByRuc(id);
        if (company) {
          return {
            clientId: company.companyRuc || id,
            fullName:
              company.socialReason ||
              company.companyName ||
              company.companyRuc ||
              id,
            personType: 'JURIDICA',
            address: company.companyAddress ?? null,
            email: company.companyEmails?.[0]?.correo ?? null,
            phone: company.companyPhones?.[0]?.numero ?? null,
          };
        }
      } catch {
        // Fallback to customer lookup below
      }
    }

    const customer = await this.customerRepo.findByIdentification(id);
    if (!customer) return null;

    const fullName = `${customer.firstName ?? ''} ${customer.lastName ?? ''}`.trim();
    return {
      clientId: customer.customerId || id,
      fullName: fullName || id,
      personType: 'NATURAL',
      address: customer.address ?? null,
      email: customer.emails?.[0] ?? null,
      phone: customer.phoneNumbers?.[0] ?? null,
    };
  }
}
