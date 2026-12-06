import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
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

interface RawConnectionLookupItem {
  connectionId: string;
  clientId: string;
  clientName?: string | null;
  connectionCadastralKey?: string | null;
  connectionMeterNumber?: string | null;
  connectionMeterNumberCurrent?: string | null;
  connectionSector?: string | number | null;
  connectionAccount?: string | number | null;
  connectionAddress?: string | null;
  connectionRateName?: string | null;
  connectionStatus?: string | null;
}

function isHttpNotFoundError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const errObj = error as {
    response?: { status?: number };
    status?: number;
    statusCode?: number;
  };
  return (
    errObj.response?.status === 404 ||
    errObj.status === 404 ||
    errObj.statusCode === 404
  );
}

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
 * BenefitProcessRepositoryImpl — Implementación HTTP (Capa de Infraestructura) para empleados.
 * Zero `any`.
 */
export class BenefitProcessRepositoryImpl implements BenefitProcessRepository {
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getRequirements(
    benefitType?: BenefitType,
  ): Promise<BenefitRequirementResponseDto[]> {
    const params: Record<string, string> = {};
    if (benefitType) params['benefitType'] = benefitType;
    const response = await this.client.get<
      ApiResponse<BenefitRequirementResponseDto[]>
    >('/benefit-process/requirements', { params });
    return response.data?.data ?? [];
  }

  async submitRequest(
    dto: SubmitBenefitRequestDto,
  ): Promise<SubmitBenefitResponseDto> {
    const formData = new FormData();
    formData.append('connectionId', dto.connectionId.trim());
    formData.append('benefitType', dto.benefitType);
    formData.append('personType', dto.personType ?? 'NATURAL');
    formData.append('channelCode', dto.channelCode ?? 'VENTANILLA_PRESENCIAL');

    if (dto.beneficiaryClientId?.trim()) {
      formData.append('beneficiaryClientId', dto.beneficiaryClientId.trim());
    }
    if (dto.address?.trim()) formData.append('address', dto.address.trim());
    if (dto.cadastralKey?.trim()) {
      formData.append('cadastralKey', dto.cadastralKey.trim());
    }
    if (dto.conadisCard?.trim()) {
      formData.append('conadisCard', dto.conadisCard.trim());
    }
    if (
      dto.disabilityPercentage !== undefined &&
      dto.disabilityPercentage !== null
    ) {
      formData.append('disabilityPercentage', String(dto.disabilityPercentage));
    }
    if (dto.expirationDate?.trim()) {
      formData.append('expirationDate', dto.expirationDate.trim());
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
      ApiResponse<SubmitBenefitResponseDto>
    >('/benefit-process/requests/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.data;
  }

  async validateDocuments(
    requestId: string,
    dto: ValidateBenefitDocumentsRequestDto,
  ): Promise<ValidateBenefitDocumentsResponseDto> {
    const response = await this.client.patch<
      ApiResponse<ValidateBenefitDocumentsResponseDto>
    >(
      `/benefit-process/requests/${encodeURIComponent(requestId)}/validate-documents`,
      dto,
    );
    return response.data.data;
  }

  async resubmitDocuments(
    requestId: string,
    dto: ResubmitBenefitDocumentsRequestDto,
  ): Promise<ResubmitBenefitDocumentsResponseDto> {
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
      ApiResponse<ResubmitBenefitDocumentsResponseDto>
    >(
      `/benefit-process/requests/${encodeURIComponent(requestId)}/resubmit-documents`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return response.data.data;
  }

  async advanceStatus(
    requestId: string,
    dto: AdvanceBenefitStatusRequestDto,
  ): Promise<AdvanceBenefitStatusResponseDto> {
    const response = await this.client.patch<
      ApiResponse<AdvanceBenefitStatusResponseDto>
    >(`/benefit-process/requests/${encodeURIComponent(requestId)}/status`, dto);
    return response.data.data;
  }

  async executeDirectBenefit(
    dto: ExecuteDirectBenefitRequestDto,
  ): Promise<BenefitRecordResponseDto> {
    const encoded = encodeURIComponent(dto.connectionId.trim());
    const primaryAttachment = resolvePrimaryAttachment(dto, [
      'CARNET_CONADIS',
      'FORMULARIO_BENEFICIO_DISCAPACIDAD',
      'FORMULARIO_BENEFICIO_TERCERA_EDAD',
    ]);

    if (primaryAttachment) {
      const formData = new FormData();
      formData.append('benefitType', dto.benefitType);
      if (dto.beneficiaryClientId?.trim()) {
        formData.append('beneficiaryClientId', dto.beneficiaryClientId.trim());
      }
      if (dto.resolutionNumber?.trim()) {
        formData.append('resolutionNumber', dto.resolutionNumber.trim());
      }
      if (dto.conadisCard?.trim()) {
        formData.append('conadisCard', dto.conadisCard.trim());
      }
      if (
        dto.disabilityPercentage !== undefined &&
        dto.disabilityPercentage !== null
      ) {
        formData.append(
          'disabilityPercentage',
          String(dto.disabilityPercentage),
        );
      }
      if (dto.startDate?.trim()) {
        formData.append('startDate', dto.startDate.trim());
      }
      if (dto.expirationDate?.trim()) {
        formData.append('expirationDate', dto.expirationDate.trim());
      }
      if (primaryAttachment.documentTypeCode) {
        formData.append('documentTypeCode', primaryAttachment.documentTypeCode);
      }
      formData.append('file', primaryAttachment.file);

      const response = await this.client.post<
        ApiResponse<BenefitRecordResponseDto>
      >(`/benefit-process/connections/${encoded}/apply`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data;
    }

    const response = await this.client.post<
      ApiResponse<BenefitRecordResponseDto>
    >(`/benefit-process/connections/${encoded}/apply`, {
      benefitType: dto.benefitType,
      beneficiaryClientId: dto.beneficiaryClientId?.trim() || undefined,
      resolutionNumber: dto.resolutionNumber?.trim() || undefined,
      conadisCard: dto.conadisCard?.trim() || undefined,
      disabilityPercentage: dto.disabilityPercentage ?? undefined,
      startDate: dto.startDate?.trim() || undefined,
      expirationDate: dto.expirationDate?.trim() || undefined,
      requestId: dto.requestId?.trim() || undefined,
      documentId: dto.documentId?.trim() || undefined,
    });
    return response.data.data;
  }

  async revokeBenefit(
    benefitId: string,
    dto: RevokeBenefitRequestDto,
  ): Promise<BenefitRecordResponseDto> {
    const response = await this.client.patch<
      ApiResponse<BenefitRecordResponseDto>
    >(
      `/benefit-process/records/${encodeURIComponent(benefitId)}/revoke`,
      dto,
    );
    return response.data.data;
  }

  async getConnectionStatus(
    connectionId: string,
  ): Promise<BenefitConnectionStatusResponseDto> {
    const response = await this.client.get<
      ApiResponse<BenefitConnectionStatusResponseDto>
    >(
      `/benefit-process/connections/${encodeURIComponent(connectionId.trim())}/status`,
    );
    return response.data.data;
  }

  async findConnectionsByQuery(
    query: string,
  ): Promise<BenefitConnectionOptionDto[]> {
    const normalized = query.trim();
    if (!normalized) return [];
    try {
      const response = await this.client.get<
        ApiResponse<RawConnectionLookupItem[]>
      >(
        `/connections/find-connection-by-cadastral-key-or-card-id/${encodeURIComponent(normalized)}`,
        { params: { limit: 100, offset: 0 } },
      );
      const rawItems = response.data?.data ?? [];
      return rawItems.map((item) => ({
        connectionId: item.connectionId,
        clientId: item.clientId,
        clientName: item.clientName ?? null,
        cadastralKey: item.connectionCadastralKey || item.connectionId,
        meterNumber:
          item.connectionMeterNumberCurrent ??
          item.connectionMeterNumber ??
          null,
        sector:
          item.connectionSector !== undefined && item.connectionSector !== null
            ? String(item.connectionSector)
            : null,
        account:
          item.connectionAccount !== undefined &&
          item.connectionAccount !== null
            ? String(item.connectionAccount)
            : null,
        address: item.connectionAddress ?? null,
        rateName: item.connectionRateName ?? null,
        status: item.connectionStatus ?? null,
      }));
    } catch (error: unknown) {
      if (isHttpNotFoundError(error)) return [];
      throw error;
    }
  }

  async listRequests(
    query: ListBenefitRequestsQueryDto = {},
  ): Promise<PaginatedBenefitRequestsResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.status) params['status'] = query.status;
    if (query.benefitType) params['benefitType'] = query.benefitType;
    if (query.connectionId?.trim()) {
      params['connectionId'] = query.connectionId.trim();
    }
    if (query.clientId?.trim()) params['clientId'] = query.clientId.trim();
    if (query.analystId?.trim()) params['analystId'] = query.analystId.trim();
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedBenefitRequestsResponseDto>
    >('/benefit-process/requests', { params });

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
  ): Promise<BenefitRequestResponseDto> {
    const response = await this.client.get<
      ApiResponse<BenefitRequestResponseDto>
    >(`/benefit-process/requests/${encodeURIComponent(requestId)}`);
    return response.data.data;
  }

  async listRecords(
    query: ListBenefitRecordsQueryDto = {},
  ): Promise<PaginatedBenefitRecordsResponseDto> {
    const params: Record<string, string | number> = {};
    if (query.connectionId?.trim()) {
      params['connectionId'] = query.connectionId.trim();
    }
    if (query.clientId?.trim()) params['clientId'] = query.clientId.trim();
    if (query.benefitType) params['benefitType'] = query.benefitType;
    if (query.status) params['status'] = query.status;
    if (query.limit !== undefined) params['limit'] = query.limit;
    if (query.offset !== undefined) params['offset'] = query.offset;

    const response = await this.client.get<
      ApiResponse<PaginatedBenefitRecordsResponseDto>
    >('/benefit-process/records', { params });

    return (
      response.data?.data ?? {
        items: [],
        total: 0,
        limit: query.limit ?? 20,
        offset: query.offset ?? 0,
      }
    );
  }

  async getRecordsByConnection(
    connectionId: string,
  ): Promise<BenefitRecordResponseDto[]> {
    const response = await this.client.get<
      ApiResponse<BenefitRecordResponseDto[]>
    >(
      `/benefit-process/connections/${encodeURIComponent(connectionId.trim())}/records`,
    );
    return response.data?.data ?? [];
  }

  async getUnifiedDocumentPreview(
    documentId: string,
  ): Promise<UnifiedBenefitDocumentPreviewDto> {
    const response = await this.client.get<
      ApiResponse<UnifiedBenefitDocumentPreviewDto>
    >(`/Documents/${encodeURIComponent(documentId)}`);
    return response.data.data;
  }
}
