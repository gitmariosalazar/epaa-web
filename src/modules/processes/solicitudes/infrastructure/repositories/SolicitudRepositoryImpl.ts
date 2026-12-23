import type {
  RequestDetailByClientResponse,
  Solicitud,
  SolicitudOrdenTrabajoResponse,
  TrackingSolicitudResponse
} from '../../domain/models/Solicitud';
import type { CreatedInspectionInvoiceResult } from '../../domain/models/InspectionInvoicePreview';
import type {
  SolicitudRepository,
  CreateInspectionInvoiceDto,
  ConfirmPaymentDto,
  EmitInspectionOrderDto,
  StartInspectionDto,
  SubmitInspectionReportDto,
  UploadSignedInspectionReportDto,
  UploadSignedInspectionReportResult,
  ApproveInspectionReportDto,
  GenerateContractDto,
  GeneratedContractResult,
  AttachGeneratedContractDocumentsDto,
  SignContractDto,
  RejectContractSignatureDto,
  EmitInstallationOrderDto,
  StartInstallationDto,
  RegisterCadastralDto
} from '../../domain/repositories/SolicitudRepository';
import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import type {
  SubmitWithDocumentsRequest,
  SubmitWithDocumentsResponse
} from '../../domain/dto/submit-with-documents.request';
import type { RejectPaymentDto } from '../../domain/repositories/SolicitudRepository';

// ─── API DTO definitions ──────────────────────────────────────────────────────
export interface DocumentoAdjuntoResponse {
  id: string;
  tipodocumento: string;
  url: string;
  estadoValidacion: string;
  observacion: string | null;
}

export interface ExpedienteResponse {
  solicitudId: string;
  estado: string;
  tipoPersona: string;
  tipoAcometida: string;
  usoPredio: string;
  direccion: string;
  claveCatastral: string;
  coordenadas: string | null;
  datosAdicionales: Record<string, any>;
  fechaSolicitud: Date | string;
  updatedAt: Date | string;
  diasEnProceso: number;
  clienteId: string;
  analistaUsername: string | null;
  analistaNombre: string | null;
  documentos: DocumentoAdjuntoResponse[];
  facturaId: string | null;
  numeroFactura: string | null;
  montofactura: number | null;
  estadoPago: string | null;
  fechaVencimiento: Date | string | null;
  fechaPago: Date | string | null;
  metodoPago: string | null;
  urlComprobante: string | null;
  informeId: string | null;
  resultadoInforme: string | null;
  costoMateriales: number | null;
  costoManoObra: number | null;
  costoTotal: number | null;
  informeAprobado: boolean | null;
  motivoRechazo: string | null;
  urlInformeFirmado?: string | null;
  contratoId: string | null;
  numeroContrato: string | null;
  estadoFirma: string | null;
  valorTotal: number | null;
  urlContratoFirmado: string | null;
  urlContratoAguaGenerado?: string | null;
  urlContratoCanalizacionGenerado?: string | null;
  urlContratoAguaFirmado?: string | null;
  urlContratoCanalizacionFirmado?: string | null;
  observacionFirma?: string | null;
  numeroCuenta: string | null;
  numeroMedidor: string | null;
  servicioActivo: boolean | null;
  fechaActivacion: Date | string | null;
  solicitudNumero: string | null;
}

// ─── Helper ───────────────────────────────────────────────────────────────────
const isNotFoundError = (err: any): boolean => {
  const msg = (err?.message ?? '').toLowerCase();
  return (
    msg.includes('no encontrado') ||
    msg.includes('not found') ||
    msg.includes('404')
  );
};

export class SolicitudRepositoryImpl implements SolicitudRepository {
  private readonly client: HttpClientInterface;

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  // ── Getters ────────────────────────────────────────────────────────────────

  async getExpedientesByCliente(clienteId: string): Promise<Solicitud[]> {
    if (!clienteId) throw new Error('Cliente ID is required');
    let rawList: ExpedienteResponse[];
    try {
      const response = await this.client.get<ApiResponse<ExpedienteResponse[]>>(
        `/requests/${clienteId}/expedientes`
      );
      rawList = response.data?.data || [];
    } catch (err: any) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
    return rawList.map(
      (exp): Solicitud => ({
        ...exp,
        estado: mapEstado(exp.estado),
        solicitudNumero: exp.solicitudNumero ?? exp.solicitudId
      })
    );
  }

  async getExpedientesByAnalista(analistaId: string): Promise<Solicitud[]> {
    if (!analistaId) throw new Error('Analista ID is required');
    let rawList: ExpedienteResponse[];
    try {
      const response = await this.client.get<ApiResponse<ExpedienteResponse[]>>(
        `/requests/${analistaId}/expedientes-internal-user`
      );
      rawList = response.data?.data || [];
    } catch (err: any) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
    return rawList.map(
      (exp): Solicitud => ({
        ...exp,
        estado: mapEstado(exp.estado),
        solicitudNumero: exp.solicitudNumero ?? exp.solicitudId
      })
    );
  }

  async getTrackingByClienteId(
    clienteId: string
  ): Promise<TrackingSolicitudResponse[]> {
    if (!clienteId) throw new Error('Cliente ID is required');
    try {
      const response = await this.client.get<
        ApiResponse<TrackingSolicitudResponse[]>
      >(`/requests/${clienteId}/tracking`);
      return response.data?.data || [];
    } catch (err: any) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  }

  async getTrackingBySolicitudId(
    solicitudId: string
  ): Promise<TrackingSolicitudResponse | null> {
    if (!solicitudId) throw new Error('Solicitud ID is required');
    try {
      const response = await this.client.get<
        ApiResponse<TrackingSolicitudResponse>
      >(`/requests/${solicitudId}/tracking-by-solicitud-id`);
      return response.data?.data || null;
    } catch (err: any) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  }

  async getTrackingByAnalistaId(
    analistaId: string
  ): Promise<TrackingSolicitudResponse[]> {
    if (!analistaId) throw new Error('Analista ID is required');
    try {
      const response = await this.client.get<
        ApiResponse<TrackingSolicitudResponse[]>
      >(`/requests/${analistaId}/tracking-internal-user`);
      return response.data?.data || [];
    } catch (err: any) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  }

  async getRequestDetailByRequestIdOrNumber(
    requestNumberOrId: string
  ): Promise<RequestDetailByClientResponse | null> {
    if (!requestNumberOrId)
      throw new Error('El número o ID de la solicitud es requerido');
    try {
      const response = await this.client.get<
        ApiResponse<RequestDetailByClientResponse>
      >(`/requests/${requestNumberOrId}/detail-by-id-or-number`);
      return response.data?.data || null;
    } catch (err: any) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  }

  async getOrdenesTrabajoBysSolicitudId(
    solicitudId: string
  ): Promise<SolicitudOrdenTrabajoResponse[]> {
    if (!solicitudId) {
      throw new Error('El ID de la solicitud es requerido');
    }
    // Ajusta el endpoint según tu backend real. Ejemplo:
    const response = await this.client.get<
      ApiResponse<SolicitudOrdenTrabajoResponse[]>
    >(`/requests/${solicitudId}/ordenes-trabajo`);
    return response.data?.data || [];
  }

  // ── Fase 3 — Validación documental ────────────────────────────────────────

  async validateDocuments(
    solicitudId: string,
    decisions: {
      documentId: string;
      validationStatus: 'APROBADO' | 'RECHAZADO';
      observation?: string;
    }[],
    validatorId: string
  ): Promise<void> {
    if (!solicitudId) throw new Error('Solicitud ID is required');
    if (!validatorId) throw new Error('Validator ID is required');
    if (!decisions?.length)
      throw new Error('At least one decision is required');

    await this.client.patch<void>('/document-validation/solicitudes/validar', {
      solicitudId,
      dto: { decisions, validatorId }
    });
  }

  // ── Fase 4 — Factura de inspección ────────────────────────────────────────

  async createInspectionInvoice(
    dto: CreateInspectionInvoiceDto
  ): Promise<CreatedInspectionInvoiceResult> {
    if (!dto.requestId) throw new Error('El ID de la solicitud es requerido');
    if (dto.conceptId == null)
      throw new Error('El ID del concepto es requerido');
    if (dto.amount == null || dto.amount <= 0)
      throw new Error('El monto debe ser mayor a cero');
    if (!dto.expirationDate)
      throw new Error('La fecha de vencimiento es requerida');

    const response = await this.client.post<
      ApiResponse<CreatedInspectionInvoiceResult>
    >('/inspection-invoice/create_inspection_invoice', dto);

    const created = response.data?.data;
    if (!created) {
      throw new Error(
        'El servidor no devolvió los datos de la factura generada'
      );
    }

    return created;
  }

  // ── Fase 5 — Confirmar pago ────────────────────────────────────────────────

  async confirmPayment(dto: ConfirmPaymentDto): Promise<void> {
    if (!dto.invoiceId) throw new Error('El ID de la factura es requerido');
    if (!dto.paymentMethod) throw new Error('El método de pago es requerido');
    if (!dto.paymentReference)
      throw new Error('La referencia de pago es requerida');
    if (!dto.collectorId) throw new Error('El ID del recaudador es requerido');

    await this.client.patch<void>('/payment-confirmation/facturas/pagar', dto);
  }

  async rejectPayment(dto: RejectPaymentDto): Promise<void> {
    if (!dto.invoiceId) throw new Error('El ID de la factura es requerido');
    if (!dto.adminId) throw new Error('El ID del administrador es requerido');
    if (!dto.reason) throw new Error('El motivo de rechazo es requerido');

    await this.client.patch<void>(
      `/payment-confirmation/facturas/${dto.invoiceId}/rechazar`,
      {
        adminId: dto.adminId,
        reason: dto.reason
      }
    );
  }

  // ── Fase 6 — Emitir OT de inspección ─────────────────────────────────────

  async emitInspectionOrder(dto: EmitInspectionOrderDto): Promise<void> {
    if (!dto.solicitudId) throw new Error('El ID de la solicitud es requerido');
    if (!dto.technicianId) throw new Error('El ID del técnico es requerido');
    if (!dto.scheduledDate) throw new Error('La fecha programada es requerida');
    if (!dto.emitterId) throw new Error('El ID del emisor es requerido');

    // Backend DTO: IssueInspectionOrderGatewayRequest
    // POST /inspection-order/solicitudes/emitir
    await this.client.post<void>('/inspection-order/solicitudes/emitir', {
      solicitudId: dto.solicitudId,
      technicianId: dto.technicianId,
      description: dto.notes ?? 'Orden de inspección técnica',
      priorityId: dto.priorityId ?? 1,
      scheduledDate: dto.scheduledDate,
      creatorId: dto.emitterId
    });
  }

  // ── Fase 7 — Iniciar inspección ───────────────────────────────────────────

  async startInspection(dto: StartInspectionDto): Promise<void> {
    if (!dto.workOrderId) throw new Error('El ID de la OT es requerido');
    if (!dto.technicianId) throw new Error('El ID del técnico es requerido');

    // Backend DTO: StartInspectionGatewayRequest
    // PATCH /inspection-order/ordenes/iniciar
    await this.client.patch<void>('/inspection-order/ordenes/iniciar', {
      workOrderId: dto.workOrderId,
      technicianId: dto.technicianId,
      startStatusId: dto.startStatusId ?? 2
    });
  }

  // ── Fase 8 — Subir informe técnico ────────────────────────────────────────

  async submitInspectionReport(dto: SubmitInspectionReportDto): Promise<void> {
    if (!dto.workOrderId) throw new Error('El ID de la OT es requerido');
    if (!dto.solicitudId) throw new Error('El ID de la solicitud es requerido');
    if (!dto.result)
      throw new Error('El resultado de la inspección es requerido');
    if (!dto.technicianId) throw new Error('El ID del técnico es requerido');

    await this.client.post<void>('/inspection-report/ordenes/informe', dto);
  }

  // ── Fase 9 (previo) — Subir informe técnico PDF firmado ──────────────────

  async uploadSignedInspectionReport(
    dto: UploadSignedInspectionReportDto
  ): Promise<UploadSignedInspectionReportResult> {
    if (!dto.reportId) throw new Error('El ID del informe es requerido');
    if (!dto.userId) throw new Error('El ID del usuario es requerido');
    if (!dto.signedReportFile) {
      throw new Error(
        'Debe adjuntar el archivo PDF firmado del informe técnico'
      );
    }

    const formData = new FormData();
    formData.append('reportId', dto.reportId);
    formData.append('userId', dto.userId);
    if (dto.solicitudId?.trim()) {
      formData.append('solicitudId', dto.solicitudId.trim());
    }
    if (dto.documentTypeCode?.trim()) {
      formData.append('documentTypeCode', dto.documentTypeCode.trim());
    }
    formData.append('file', dto.signedReportFile);

    const response = await this.client.patch<
      ApiResponse<UploadSignedInspectionReportResult>
    >('/inspection-report/informes/documento-firmado', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    const data = response.data?.data;
    if (!data?.signedReportUrl) {
      throw new Error(
        'El servidor no devolvió la referencia del informe firmado cargado'
      );
    }

    return data;
  }

  // ── Fase 9 — Aprobar / rechazar informe ──────────────────────────────────

  async approveInspectionReport(
    dto: ApproveInspectionReportDto
  ): Promise<void> {
    if (!dto.reportId) throw new Error('El ID del informe es requerido');
    if (!dto.approverId) throw new Error('El ID del aprobador es requerido');

    await this.client.patch<void>('/inspection-report/informes/aprobar', dto);
  }

  // ── Fase 10 — Generar contrato (número automático + 2 PDFs generados) ─────

  async generateContract(
    dto: GenerateContractDto
  ): Promise<GeneratedContractResult> {
    if (!dto.solicitudId) throw new Error('El ID de la solicitud es requerido');
    if (!dto.generatorId) throw new Error('El ID del generador es requerido');

    const response = await this.client.post<
      ApiResponse<GeneratedContractResult>
    >('/contracts/solicitudes/generar', dto);

    const created = response.data?.data;
    if (!created?.contractId || !created?.contractNumber) {
      throw new Error(
        'El servidor no devolvió los datos del contrato generado'
      );
    }

    return created;
  }

  async attachGeneratedContractDocuments(
    dto: AttachGeneratedContractDocumentsDto
  ): Promise<GeneratedContractResult> {
    if (!dto.contractId) throw new Error('El ID del contrato es requerido');
    if (!dto.userId) throw new Error('El ID del usuario es requerido');
    if (!dto.waterContractFile && !dto.sewerContractFile) {
      throw new Error(
        'Debe adjuntar al menos un PDF generado del contrato (Agua Potable o Canalización)'
      );
    }

    const formData = new FormData();
    formData.append('contractId', dto.contractId);
    formData.append('userId', dto.userId);
    if (dto.solicitudId?.trim()) {
      formData.append('solicitudId', dto.solicitudId.trim());
    }
    if (dto.waterContractFile) {
      formData.append('waterFile', dto.waterContractFile);
    }
    if (dto.sewerContractFile) {
      formData.append('sewerFile', dto.sewerContractFile);
    }

    const response = await this.client.patch<
      ApiResponse<GeneratedContractResult>
    >('/contracts/documentos-generados', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });

    const updated = response.data?.data;
    if (!updated) {
      throw new Error(
        'El servidor no devolvió confirmación de los contratos generados'
      );
    }
    return updated;
  }

  // ── Fase 11 — Firmar contrato (2 documentos o 1 retrocompatible) ──────────

  async signContract(dto: SignContractDto): Promise<void> {
    if (!dto.contractId) throw new Error('El ID del contrato es requerido');
    if (!dto.signatureStatus)
      throw new Error('El estado de firma es requerido');
    if (!dto.userId) throw new Error('El ID del usuario es requerido');

    const normalizedUrl = dto.signedContractUrl?.trim();
    const normalizedWaterUrl = dto.waterSignedContractUrl?.trim();
    const normalizedSewerUrl = dto.sewerSignedContractUrl?.trim();
    const hasExistingUrls = Boolean(
      normalizedUrl || normalizedWaterUrl || normalizedSewerUrl
    );
    const hasFiles = Boolean(
      dto.waterSignedFile || dto.sewerSignedFile || dto.signedContractFile
    );

    if (!hasFiles && !hasExistingUrls) {
      throw new Error(
        'Debe adjuntar al menos un contrato firmado (Agua Potable y/o Canalización) o indicar su URL'
      );
    }

    if (hasFiles) {
      const formData = new FormData();
      formData.append('contractId', dto.contractId);
      formData.append('signatureStatus', dto.signatureStatus);
      formData.append('userId', dto.userId);
      if (dto.solicitudId?.trim()) {
        formData.append('solicitudId', dto.solicitudId.trim());
      }
      if (dto.documentTypeCode?.trim()) {
        formData.append('documentTypeCode', dto.documentTypeCode.trim());
      }
      if (dto.waterSignedFile) {
        formData.append('waterFile', dto.waterSignedFile);
      }
      if (dto.sewerSignedFile) {
        formData.append('sewerFile', dto.sewerSignedFile);
      }
      if (dto.signedContractFile) {
        formData.append('file', dto.signedContractFile);
      }

      await this.client.patch<void>('/contracts/firmar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return;
    }

    await this.client.patch<void>('/contracts/firmar', {
      contractId: dto.contractId,
      signatureStatus: dto.signatureStatus,
      signedContractUrl:
        normalizedUrl || normalizedWaterUrl || normalizedSewerUrl,
      waterSignedContractUrl: normalizedWaterUrl || undefined,
      sewerSignedContractUrl: normalizedSewerUrl || undefined,
      userId: dto.userId
    });
  }

  async rejectContractSignature(
    dto: RejectContractSignatureDto
  ): Promise<void> {
    if (!dto.contractId?.trim()) {
      throw new Error('El ID del contrato es requerido.');
    }
    if (!dto.reason?.trim() || dto.reason.trim().length < 5) {
      throw new Error(
        'Debe ingresar un motivo de observación (mínimo 5 caracteres).'
      );
    }
    if (!dto.reviewerId?.trim()) {
      throw new Error('El ID del revisor es requerido.');
    }

    await this.client.patch<void>('/contracts/observar-firma', {
      contractId: dto.contractId.trim(),
      reason: dto.reason.trim(),
      reviewerId: dto.reviewerId.trim()
    });
  }

  // ── Fase 12 — Emitir OT de instalación ───────────────────────────────────

  async emitInstallationOrder(dto: EmitInstallationOrderDto): Promise<void> {
    if (!dto.solicitudId) throw new Error('El ID de la solicitud es requerido');
    if (!dto.technicianId) throw new Error('El ID del técnico es requerido');
    if (!dto.scheduledDate) throw new Error('La fecha programada es requerida');
    if (!dto.emitterId) throw new Error('El ID del emisor es requerido');

    // Backend DTO: IssueInstallationOrderGatewayRequest
    // POST /installation-order/solicitudes/emitir-ot
    await this.client.post<void>('/installation-order/solicitudes/emitir-ot', {
      solicitudId: dto.solicitudId,
      technicianId: dto.technicianId,
      description: dto.notes ?? 'Orden de instalación de acometida',
      priorityId: dto.priorityId ?? 1,
      scheduledDate: dto.scheduledDate,
      creatorId: dto.emitterId
    });
  }

  // ── Fase 13 — Iniciar instalación ────────────────────────────────────────

  async startInstallation(dto: StartInstallationDto): Promise<void> {
    if (!dto.workOrderId) throw new Error('El ID de la OT es requerido');
    if (!dto.technicianId) throw new Error('El ID del técnico es requerido');

    await this.client.patch<void>('/installation-order/ordenes/iniciar', dto);
  }

  // ── Fase 14 — Registro catastral y activación ────────────────────────────

  async registerCadastral(dto: RegisterCadastralDto): Promise<void> {
    if (!dto.solicitudId) throw new Error('El ID de la solicitud es requerido');
    if (!dto.cadastralKey) throw new Error('La clave catastral es requerida');
    if (!dto.meterNumber) throw new Error('El número de medidor es requerido');
    if (!dto.exactAddress) throw new Error('La dirección exacta es requerida');
    if (!dto.accountNumber) throw new Error('El número de cuenta es requerido');
    if (!dto.installationDate)
      throw new Error('La fecha de instalación es requerida');
    if (!dto.registratorId)
      throw new Error('El ID del registrador es requerido');

    await this.client.post<void>(
      '/cadastral/solicitudes/registro-catastral',
      dto
    );
  }

  async submitWithDocuments(
    dto: SubmitWithDocumentsRequest
  ): Promise<SubmitWithDocumentsResponse> {
    if (!dto.userId) throw new Error('El ID del usuario es requerido');
    if (!dto.clientId) throw new Error('El ID del cliente es requerido');
    if (!dto.personType) throw new Error('El tipo de persona es requerido');
    if (!dto.connectionType)
      throw new Error('El tipo de conexión es requerido');
    if (!dto.propertyUse)
      throw new Error('El uso de la propiedad es requerido');
    if (!dto.address) throw new Error('La dirección es requerida');
    if (dto.longitude === undefined)
      throw new Error('La longitud es requerida');
    if (dto.latitude === undefined) throw new Error('La latitud es requerida');
    if (!dto.additionalInfo)
      throw new Error('La información adicional es requerida');
    if (!dto.documents) throw new Error('Los documentos son requeridos');

    const formData = new FormData();
    formData.append('clientId', dto.clientId);
    formData.append('userId', dto.userId);
    formData.append('personType', dto.personType);
    formData.append('connectionType', dto.connectionType);
    formData.append('propertyUse', dto.propertyUse);
    formData.append('address', dto.address);
    formData.append('cadastralKey', dto.cadastralKey);

    if (dto.longitude !== null) {
      formData.append('longitude', String(dto.longitude));
    }
    if (dto.latitude !== null) {
      formData.append('latitude', String(dto.latitude));
    }

    formData.append('additionalInfo', JSON.stringify(dto.additionalInfo));
    if (dto.intakeChannel) {
      formData.append('intakeChannel', dto.intakeChannel);
    }

    const docTypeIds: string[] = [];
    const docDescriptions: string[] = [];
    dto.documents.forEach((doc) => {
      docTypeIds.push(doc.documentTypeId);
      docDescriptions.push(doc.descriptionAdditional?.trim() ?? '');
      if (doc.file) {
        formData.append('files', doc.file);
      }
    });
    formData.append('documentTypeIds', docTypeIds.join(','));
    if (docDescriptions.some((d) => d.length > 0)) {
      formData.append('documentDescriptions', JSON.stringify(docDescriptions));
    }

    // Print the DTO being sent
    const debugDto: Record<string, unknown> = {};
    Array.from(formData.keys()).forEach((key) => {
      const values = formData.getAll(key);
      if (values.length === 1) {
        const val = values[0];
        if (val instanceof File) {
          debugDto[key] = { name: val.name, size: val.size, type: val.type };
        } else {
          try {
            debugDto[key] = JSON.parse(val as string);
          } catch {
            debugDto[key] = val;
          }
        }
      } else {
        debugDto[key] = values.map((val) => {
          if (val instanceof File) {
            return { name: val.name, size: val.size, type: val.type };
          }
          try {
            return JSON.parse(val as string);
          } catch {
            return val;
          }
        });
      }
    });

    const response = await this.client.post<
      ApiResponse<SubmitWithDocumentsResponse>
    >('/requests/submit-with-documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data?.data || ({} as SubmitWithDocumentsResponse);
  }

  // ── Document and Receipt Uploads (Admin on behalf of Customer) ───────────

  async updateConnectionDocument(
    documentId: string,
    file: File,
    userId: string,
    requestId: string,
    documentTypeId: number
  ): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('userId', userId);
      formData.append('requestId', requestId);
      formData.append('documentTypeId', documentTypeId.toString());
      formData.append('validatorId', userId);

      const response = await this.client.put<any>(
        `/connection-documents/${documentId}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return (
        response.status_code === 200 ||
        response.status_code === 201 ||
        !!response.data
      );
    } catch (error) {
      console.error('Error in updateConnectionDocument:', error);
      return false;
    }
  }

  async submitCorrections(
    solicitudId: string,
    userId: string,
    files: File[],
    documentIds: string[]
  ): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append('userId', userId);
      formData.append('documentIds', documentIds.join(','));

      files.forEach((file) => {
        formData.append('files', file);
      });

      const response = await this.client.post<any>(
        `/requests/${solicitudId}/corrections`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return (
        response.status_code === 200 ||
        response.status_code === 201 ||
        !!response.data
      );
    } catch (error) {
      console.error('Error in submitCorrections:', error);
      return false;
    }
  }

  async uploadInspectionInvoiceReceipt(
    invoiceId: string,
    file: File
  ): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await this.client.put<any>(
        `/inspection-invoice/update/${invoiceId}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return (
        response.status_code === 200 ||
        response.status_code === 201 ||
        !!response.data
      );
    } catch (error) {
      console.error('Error in uploadInspectionInvoiceReceipt:', error);
      return false;
    }
  }

  async assignAnalystToRequest(
    solicitudId: string,
    analystId: string
  ): Promise<boolean> {
    try {
      const response = await this.client.put<any>(
        `/requests/${solicitudId}/assign-analyst`,
        { analystId }
      );
      return (
        response.status_code === 200 ||
        response.status_code === 201 ||
        !!response.data
      );
    } catch (error) {
      console.error('Error in assignAnalystToRequest:', error);
      return false;
    }
  }
}

// ─── Helper interno ───────────────────────────────────────────────────────────
function mapEstado(raw: string): string {
  const upper = (raw || '').toUpperCase();
  if (upper === 'REJECTED') return 'rechazada';
  if (upper === 'APPROVED' || upper === 'ACTIVE') return 'aprobada';
  if (upper === 'COMPLETED') return 'completada';
  // BPMN states are returned as-is so SolicitudConfig can display them
  return raw;
}
