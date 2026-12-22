import type {
  ConfirmPaymentDto,
  SolicitudRepository
} from '../../domain/repositories/SolicitudRepository';

export type PaymentConfirmationPort = Pick<
  SolicitudRepository,
  'uploadInspectionInvoiceReceipt' | 'confirmPayment'
>;

export interface ConfirmPaymentWithOptionalReceiptInput
  extends ConfirmPaymentDto {
  localFile?: File;
}

/**
 * Caso de uso que coordina la subida opcional del comprobante y la confirmación del pago (Fase 5).
 *
 * SRP: Encapsula la secuencia de aplicación (subir comprobante -> confirmar pago).
 * DIP/ISP: Depende solo de PaymentConfirmationPort.
 */
export class ConfirmPaymentWithOptionalReceiptUseCase {
  private readonly repository: PaymentConfirmationPort;

  constructor(repository: PaymentConfirmationPort) {
    this.repository = repository;
  }

  async execute(input: ConfirmPaymentWithOptionalReceiptInput): Promise<void> {
    const { localFile, ...confirmDto } = input;

    if (!confirmDto.invoiceId) {
      throw new Error('El ID de la factura es requerido.');
    }
    if (!confirmDto.paymentMethod?.trim()) {
      throw new Error('El método de pago es requerido.');
    }
    if (!confirmDto.paymentReference?.trim()) {
      throw new Error('Ingrese la referencia de pago.');
    }
    if (!confirmDto.collectorId) {
      throw new Error('El ID del recaudador es requerido.');
    }

    if (localFile) {
      const uploadSuccess =
        await this.repository.uploadInspectionInvoiceReceipt(
          confirmDto.invoiceId,
          localFile
        );
      if (!uploadSuccess) {
        throw new Error(
          'No se pudo subir el comprobante. Abortando confirmación.'
        );
      }
    }

    await this.repository.confirmPayment({
      ...confirmDto,
      paymentReference: confirmDto.paymentReference.trim()
    });
  }
}
