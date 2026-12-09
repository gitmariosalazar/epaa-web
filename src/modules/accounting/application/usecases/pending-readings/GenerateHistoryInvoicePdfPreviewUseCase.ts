import type { IPdfDocumentGenerator } from '@/shared/domain/services/IPdfDocumentGenerator';
import type {
  ClientHistoryInvoiceGroup,
  ClientPendingBillGroup
} from '../../../domain/models/ClientBillGroup';
import type { PendingReading } from '../../../domain/models/PendingReading';

/**
 * Segregated PDF blob generation port (ISP + DIP).
 */
export type HistoryInvoicePdfBlobGenerator = Pick<
  IPdfDocumentGenerator<ClientPendingBillGroup[]>,
  'generateBlobUrl'
>;

export type HistoryInvoicePdfPreviewRequest =
  | {
      scope: 'single';
      invoice: PendingReading;
      parentGroup?: ClientHistoryInvoiceGroup;
    }
  | {
      scope: 'global';
      groups: readonly ClientHistoryInvoiceGroup[];
    };

export interface GeneratedHistoryInvoicePdfPreview {
  blobUrl: string;
  fileName: string;
  title: string;
  description: string;
  mimeType: 'application/pdf';
}

function sanitizeFileNameSegment(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Pure mapper (SRP): adapts a single `PendingReading` row into a 1-bill
 * `ClientPendingBillGroup` so the individual PDF contains ONLY that row.
 */
export function mapSingleInvoiceToBillGroup(
  invoice: PendingReading,
  parentGroup?: ClientHistoryInvoiceGroup
): ClientPendingBillGroup {
  const fullName = `${invoice.name || ''} ${invoice.lastName || ''}`.trim();
  const totalGeneral = Number(invoice.total) || 0;
  const totalEpaa = Number(invoice.totalEpaaValue) || 0;
  const totalTrash = Number(invoice.totalTrashRate) || 0;
  const totalToPay = Number(invoice.adjustedTotal || invoice.total) || 0;

  return {
    cadastralKey: invoice.cadastralKey || parentGroup?.cadastralKey || 'SIN_CLAVE',
    address: invoice.address || parentGroup?.address || 'Sin dirección',
    rate: invoice.rate || parentGroup?.rate || 'RESIDENCIAL',
    clientName: fullName || parentGroup?.clientName || 'CONSUMIDOR FINAL',
    clientId: invoice.cardId || parentGroup?.clientId || '',
    bills: [invoice],
    totalGeneral,
    totalEpaa,
    totalTrash,
    totalImprovements: 0,
    totalToPay
  };
}

/**
 * Pure mapper (SRP): adapts all `ClientHistoryInvoiceGroup` records into
 * `ClientPendingBillGroup[]` for the complete/global history PDF.
 */
export function mapHistoryGroupsToBillGroups(
  groups: readonly ClientHistoryInvoiceGroup[]
): ClientPendingBillGroup[] {
  return groups.map((group) => ({
    cadastralKey: group.cadastralKey,
    address: group.address,
    rate: group.rate,
    clientName: group.clientName,
    clientId: group.clientId,
    bills: group.invoices,
    totalGeneral: group.totalGeneral,
    totalEpaa: group.totalEpaa,
    totalTrash: group.totalTrash,
    totalImprovements: group.totalImprovements,
    totalToPay: group.totalPaid
  }));
}

/**
 * GenerateHistoryInvoicePdfPreviewUseCase
 *
 * Layer: Application (Clean Architecture)
 * SOLID:
 * - SRP: Orchestrates mapping (single invoice vs full history) and PDF blob
 *        generation for preview.
 * - OCP: Discriminated `HistoryInvoicePdfPreviewRequest` allows adding new
 *        scopes without modifying existing consumers.
 * - DIP / ISP: Depends strictly on the `HistoryInvoicePdfBlobGenerator` port.
 */
export class GenerateHistoryInvoicePdfPreviewUseCase {
  private readonly pdfGenerator: HistoryInvoicePdfBlobGenerator;

  constructor(pdfGenerator: HistoryInvoicePdfBlobGenerator) {
    this.pdfGenerator = pdfGenerator;
  }

  async execute(
    request: HistoryInvoicePdfPreviewRequest
  ): Promise<GeneratedHistoryInvoicePdfPreview> {
    if (request.scope === 'single') {
      const singleGroup = mapSingleInvoiceToBillGroup(
        request.invoice,
        request.parentGroup
      );
      const blobUrl = await this.pdfGenerator.generateBlobUrl([singleGroup]);

      const safeKey = sanitizeFileNameSegment(singleGroup.cadastralKey) || 'Factura';
      const safeMonth = sanitizeFileNameSegment(String(request.invoice.month || ''));
      const safeYear = sanitizeFileNameSegment(String(request.invoice.year || ''));
      const periodSuffix = [safeMonth, safeYear].filter(Boolean).join('_');

      return {
        blobUrl,
        fileName: periodSuffix
          ? `Factura_${safeKey}_${periodSuffix}.pdf`
          : `Factura_${safeKey}.pdf`,
        title: `Vista Previa — Factura ${request.invoice.month}-${request.invoice.year}`,
        description: `${singleGroup.clientName} · Clave ${singleGroup.cadastralKey}`,
        mimeType: 'application/pdf'
      };
    }

    if (request.groups.length === 0) {
      throw new Error('No existen facturas en el historial para generar el PDF.');
    }

    const adaptedGroups = mapHistoryGroupsToBillGroups(request.groups);
    const totalInvoices = adaptedGroups.reduce(
      (sum, group) => sum + group.bills.length,
      0
    );

    if (totalInvoices === 0) {
      throw new Error('No existen facturas en el historial para generar el PDF.');
    }

    const blobUrl = await this.pdfGenerator.generateBlobUrl(adaptedGroups);

    return {
      blobUrl,
      fileName: 'Historial_Pagos_Todos.pdf',
      title: 'Vista Previa — Historial Completo de Pagos',
      description: `${totalInvoices} factura(s) · ${adaptedGroups.length} acometida(s)`,
      mimeType: 'application/pdf'
    };
  }
}
