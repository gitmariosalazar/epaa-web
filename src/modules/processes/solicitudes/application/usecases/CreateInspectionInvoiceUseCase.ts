import type { CreatedInspectionInvoiceResult } from '../../domain/models/InspectionInvoicePreview';
import type {
  CreateInspectionInvoiceDto,
  SolicitudRepository
} from '../../domain/repositories/SolicitudRepository';

export class CreateInspectionInvoiceUseCase {
  private readonly solicitudRepository: SolicitudRepository;

  constructor(solicitudRepository: SolicitudRepository) {
    this.solicitudRepository = solicitudRepository;
  }

  public async execute(
    dto: CreateInspectionInvoiceDto
  ): Promise<CreatedInspectionInvoiceResult> {
    if (!dto.requestId) {
      throw new Error('El ID de la solicitud es requerido');
    }
    if (dto.conceptId === undefined || dto.conceptId <= 0) {
      throw new Error('El concepto de inspección es requerido');
    }
    if (dto.amount === undefined || dto.amount <= 0) {
      throw new Error('El total de la factura debe ser mayor a cero');
    }
    if (!dto.expirationDate) {
      throw new Error('La fecha de vencimiento es requerida');
    }

    if (dto.lineItems && dto.lineItems.length > 0) {
      for (const line of dto.lineItems) {
        if (!line.description.trim()) {
          throw new Error('Cada detalle de factura debe tener una descripción');
        }
        if (line.quantity <= 0) {
          throw new Error(
            `La cantidad del concepto "${line.description}" debe ser mayor a cero`
          );
        }
        if (line.unitPrice < 0) {
          throw new Error(
            `El precio unitario del concepto "${line.description}" no puede ser negativo`
          );
        }
        const gross = line.quantity * line.unitPrice;
        if ((line.discount ?? 0) > gross + 0.01) {
          throw new Error(
            `El descuento del concepto "${line.description}" no puede superar el subtotal de la línea`
          );
        }
      }
    }

    return this.solicitudRepository.createInspectionInvoice(dto);
  }
}
