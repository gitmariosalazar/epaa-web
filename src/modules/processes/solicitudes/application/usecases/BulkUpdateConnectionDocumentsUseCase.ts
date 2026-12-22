import type { DocumentoAdjuntoResponse } from '../../domain/models/Solicitud';
import type { SolicitudRepository } from '../../domain/repositories/SolicitudRepository';

export type SolicitudDocumentUpdatePort = Pick<
  SolicitudRepository,
  'updateConnectionDocument'
>;

export interface BulkUpdateConnectionDocumentsInput {
  solicitudId: string;
  userId: string;
  files: File[];
  documentIds: string[];
  existingDocuments: readonly DocumentoAdjuntoResponse[];
}

/**
 * Caso de uso para reemplazar múltiples documentos rechazados en lote.
 *
 * SRP: Valida correspondencia entre archivos y documentos originales y coordina su carga.
 * DIP/ISP: Depende únicamente de SolicitudDocumentUpdatePort.
 */
export class BulkUpdateConnectionDocumentsUseCase {
  private readonly documentRepository: SolicitudDocumentUpdatePort;

  constructor(documentRepository: SolicitudDocumentUpdatePort) {
    this.documentRepository = documentRepository;
  }

  async execute(input: BulkUpdateConnectionDocumentsInput): Promise<boolean> {
    const { solicitudId, userId, files, documentIds, existingDocuments } =
      input;

    if (!solicitudId) {
      throw new Error('El ID de la solicitud es requerido.');
    }
    if (!userId) {
      throw new Error('El ID de usuario es requerido.');
    }
    if (!files.length || files.length !== documentIds.length) {
      throw new Error(
        'La cantidad de archivos no coincide con la cantidad de documentos a actualizar.'
      );
    }

    const uploads = files.map((file, index) => {
      const docId = documentIds[index];
      const originalDoc = existingDocuments.find((doc) => doc.id === docId);

      if (!originalDoc) {
        throw new Error(`Documento original no encontrado: ${docId}`);
      }

      return this.documentRepository.updateConnectionDocument(
        docId,
        file,
        userId,
        solicitudId,
        Number(originalDoc.tipodocumento)
      );
    });

    const results = await Promise.all(uploads);
    return results.every(Boolean);
  }
}
