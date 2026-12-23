import type {
  SubmitWithDocumentsRequest,
  SubmitWithDocumentsResponse
} from '../dto/submit-with-documents.request';
import type {
  SubmitInspectionReportDto,
  WaterInspectionDetailDto,
  SewerInspectionDetailDto
} from '../dto/submit-inspection-report.dto';
import type {
  RequestDetailByClientResponse,
  Solicitud,
  SolicitudOrdenTrabajoResponse,
  TrackingSolicitudResponse
} from '../models/Solicitud';
import type { CreatedInspectionInvoiceResult } from '../models/InspectionInvoicePreview';

export type {
  SubmitInspectionReportDto,
  WaterInspectionDetailDto,
  SewerInspectionDetailDto
};

export interface SolicitudRepository {
  getExpedientesByCliente(clienteId: string): Promise<Solicitud[]>;
  getExpedientesByAnalista(analistaId: string): Promise<Solicitud[]>;
  getTrackingByClienteId(
    clienteId: string
  ): Promise<TrackingSolicitudResponse[]>;
  getTrackingBySolicitudId(
    solicitudId: string
  ): Promise<TrackingSolicitudResponse | null>;
  getTrackingByAnalistaId(
    analistaId: string
  ): Promise<TrackingSolicitudResponse[]>;
  getRequestDetailByRequestIdOrNumber(
    requestNumberOrId: string
  ): Promise<RequestDetailByClientResponse | null>;

  /** Órdenes de trabajo (inspección e instalación) ligadas a una solicitud */
  getOrdenesTrabajoBysSolicitudId(
    solicitudId: string
  ): Promise<SolicitudOrdenTrabajoResponse[]>;

  // Fase 1 y 2: Enviar solicitud con documentos
  /**
   * OPERACIÓN ATÓMICA: Crea la solicitud, inserta documentos y transiciona
   * a DOCS_SUBMITTED en una única transacción PostgreSQL.
   */
  submitWithDocuments(
    dto: SubmitWithDocumentsRequest
  ): Promise<SubmitWithDocumentsResponse>;

  // Fase 3 — Validación documental
  validateDocuments(
    solicitudId: string,
    decisions: {
      documentId: string;
      validationStatus: 'APROBADO' | 'RECHAZADO';
      observation?: string;
    }[],
    validatorId: string
  ): Promise<void>;

  // Fase 4 — Factura de inspección
  createInspectionInvoice(
    dto: CreateInspectionInvoiceDto
  ): Promise<CreatedInspectionInvoiceResult>;

  // Fase 5 — Confirmar pago (analista)
  confirmPayment(dto: ConfirmPaymentDto): Promise<void>;
  rejectPayment(dto: RejectPaymentDto): Promise<void>;

  // Fase 6 — Emitir OT de inspección
  emitInspectionOrder(dto: EmitInspectionOrderDto): Promise<void>;

  // Fase 7 — Iniciar inspección
  startInspection(dto: StartInspectionDto): Promise<void>;

  // Fase 8 — Subir informe técnico
  submitInspectionReport(dto: SubmitInspectionReportDto): Promise<void>;

  // Fase 9 (previo al dictamen) — Subir solicitud / informe técnico PDF firmado
  uploadSignedInspectionReport(
    dto: UploadSignedInspectionReportDto
  ): Promise<UploadSignedInspectionReportResult>;

  // Fase 9 — Aprobar / rechazar informe
  approveInspectionReport(dto: ApproveInspectionReportDto): Promise<void>;

  // Fase 10 — Generar contrato (número automático + 2 documentos listos para firma)
  generateContract(dto: GenerateContractDto): Promise<GeneratedContractResult>;
  attachGeneratedContractDocuments(
    dto: AttachGeneratedContractDocumentsDto
  ): Promise<GeneratedContractResult>;

  // Fase 11 — Firmar contrato / observar firma del cliente
  signContract(dto: SignContractDto): Promise<void>;
  rejectContractSignature(dto: RejectContractSignatureDto): Promise<void>;

  // Fase 12 — Emitir OT de instalación
  emitInstallationOrder(dto: EmitInstallationOrderDto): Promise<void>;

  // Fase 13 — Iniciar instalación
  startInstallation(dto: StartInstallationDto): Promise<void>;

  // Fase 14 — Registro catastral y activación
  registerCadastral(dto: RegisterCadastralDto): Promise<void>;

  // ── Document and Receipt Uploads (Admin on behalf of Customer)
  updateConnectionDocument(
    documentId: string,
    file: File,
    userId: string,
    requestId: string,
    documentTypeId: number
  ): Promise<boolean>;

  submitCorrections(
    solicitudId: string,
    userId: string,
    files: File[],
    documentIds: string[]
  ): Promise<boolean>;

  uploadInspectionInvoiceReceipt(
    invoiceId: string,
    file: File
  ): Promise<boolean>;

  assignAnalystToRequest(
    solicitudId: string,
    analystId: string
  ): Promise<boolean>;
}

// ─── DTOs ────────────────────────────────────────────────────────────────────

export interface CreateInspectionInvoiceLineItemDto {
  readonly billingConceptId?: number;
  readonly mainCode: string;
  readonly auxiliaryCode?: string;
  readonly description: string;
  readonly unitOfMeasure?: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly discount?: number;
  readonly sriTaxId?: number;
  readonly sriTaxCode?: string;
}

export interface CreateInspectionInvoiceDto {
  requestId: string;
  invoiceNumber?: string;
  conceptId: number;
  amount: number;
  expirationDate: Date | string;
  collectorId?: string;
  description?: string;
  sriTaxCode?: string;
  lineItems?: readonly CreateInspectionInvoiceLineItemDto[];
}

export interface ConfirmPaymentDto {
  invoiceId: string;
  paymentMethod: string;
  paymentReference: string;
  proofOfPaymentUrl?: string;
  collectorId: string;
}

export interface RejectPaymentDto {
  invoiceId: string;
  adminId: string;
  reason: string;
}

export interface EmitInspectionOrderDto {
  solicitudId: string;
  technicianId: string;
  scheduledDate: string;
  notes?: string; // maps to backend 'description'
  priorityId?: number; // optional, default 1
  emitterId: string; // maps to backend 'creatorId'
}

export interface StartInspectionDto {
  workOrderId: string;
  technicianId: string;
  startStatusId?: number; // optional, default 2 (EN_PROCESO)
}

export interface UploadSignedInspectionReportDto {
  reportId: string;
  signedReportFile: File;
  solicitudId?: string;
  documentTypeCode?: string;
  userId: string;
}

export interface UploadSignedInspectionReportResult {
  reportId: string;
  solicitudId?: string;
  signedReportUrl: string;
  documentId?: string;
}

export interface ApproveInspectionReportDto {
  reportId: string;
  approved: boolean;
  rejectionReason?: string;
  approverId: string;
}

export interface GenerateContractDto {
  solicitudId: string;
  /** Opcional: si se omite, el backend genera automáticamente CTR-EPAA-YYYY-NNNNNN */
  contractNumber?: string;
  tariffId?: number;
  materialCost: number;
  laborCost: number;
  connectionFee: number;
  generatorId: string;
}

export interface GeneratedContractResult {
  readonly contractId: string;
  readonly solicitudId: string;
  readonly contractNumber: string;
  readonly signatureStatus?: string;
  readonly waterGeneratedContractUrl?: string | null;
  readonly sewerGeneratedContractUrl?: string | null;
}

export interface AttachGeneratedContractDocumentsDto {
  readonly contractId: string;
  readonly solicitudId?: string;
  readonly userId: string;
  readonly waterContractFile?: File | null;
  readonly sewerContractFile?: File | null;
}

export type ContractSignatureStatus =
  | 'FIRMADO_USUARIO'
  | 'FIRMADO_EPAA'
  | 'COMPLETO';

export interface SignContractDto {
  contractId: string;
  signatureStatus: ContractSignatureStatus;
  /** Physical signed Contrato de Agua Potable (EPAA-AA-FCO-07) */
  waterSignedFile?: File | null;
  /** Physical signed Contrato de Canalización (EPAA-AA-FCO-08) */
  sewerSignedFile?: File | null;
  /** Legacy single physical signed contract file (backwards-compatible) */
  signedContractFile?: File | null;
  /** Optional existing URLs when confirming/countersigning without re-uploading files */
  signedContractUrl?: string;
  waterSignedContractUrl?: string;
  sewerSignedContractUrl?: string;
  /** Optional solicitud UUID to associate the uploaded documents in documents-service */
  solicitudId?: string;
  /** Optional document type code override for single-file legacy uploads */
  documentTypeCode?: string;
  userId: string;
}

export interface RejectContractSignatureDto {
  readonly contractId: string;
  readonly reason: string;
  readonly reviewerId: string;
}

export interface EmitInstallationOrderDto {
  solicitudId: string;
  technicianId: string;
  scheduledDate: string;
  notes?: string; // maps to backend 'description'
  priorityId?: number; // optional, default 1
  emitterId: string; // maps to backend 'creatorId'
}

export interface StartInstallationDto {
  workOrderId: string;
  technicianId: string;
  startStatusId?: number; // optional, default 2 (EN_PROCESO)
}

export interface RegisterCadastralDto {
  solicitudId: string;
  contractId?: string;
  cadastralKey: string;
  meterNumber: string;
  exactAddress: string;
  longitude: number;
  latitude: number;
  connectionDiameter?: string;
  serviceType?: string;
  installationDate: string;
  accountNumber: string;
  registratorId: string;
}
