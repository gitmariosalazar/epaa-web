import type {
  UploadOwnerPaymentReceiptRequestDto,
  UploadOwnerPaymentReceiptResponseDto,
} from '../../domain/dto/owner-process.dto';
import type { OwnerProcessRepository } from '../../domain/repositories/OwnerProcessRepository';

/**
 * UploadOwnerPaymentReceiptUseCase — Caso de uso SRP para subir o reemplazar el
 * comprobante de pago (COMPROBANTE_PAGO) en ventanilla cuando la solicitud está en PAGO_PENDIENTE.
 */
export class UploadOwnerPaymentReceiptUseCase {
  private readonly repository: OwnerProcessRepository;

  constructor(repository: OwnerProcessRepository) {
    this.repository = repository;
  }

  async execute(
    requestId: string,
    dto: UploadOwnerPaymentReceiptRequestDto,
  ): Promise<UploadOwnerPaymentReceiptResponseDto> {
    const trimmedId = requestId.trim();
    if (!trimmedId) {
      throw new Error('El identificador de solicitud es obligatorio.');
    }
    if (!dto.file) {
      throw new Error('Debe seleccionar el archivo del comprobante de pago.');
    }
    return this.repository.uploadPaymentReceipt(trimmedId, dto);
  }
}
