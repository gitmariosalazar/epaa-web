import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ClientHistoryInvoiceGroup } from '../../../domain/models/ClientBillGroup';
import type { PendingReading } from '../../../domain/models/PendingReading';
import {
  GenerateHistoryInvoicePdfPreviewUseCase,
  type HistoryInvoicePdfBlobGenerator,
  type HistoryInvoicePdfPreviewRequest
} from '../../../application/usecases/pending-readings/GenerateHistoryInvoicePdfPreviewUseCase';
import { ClientPendingBillsPdfGenerator } from '../../components/templates/pdf/ClientPendingBillsPdfGenerator';

const GLOBAL_PREVIEW_KEY = '__GLOBAL__';

interface HistoryInvoicePdfPreviewState {
  isOpen: boolean;
  isLoading: boolean;
  activeKey: string | null;
  documentUrl: string | null;
  mimeType: string | null;
  fileName: string;
  title: string;
  description?: string;
  loadingMessage: string;
  errorMessage: string | null;
}

const INITIAL_STATE: HistoryInvoicePdfPreviewState = {
  isOpen: false,
  isLoading: false,
  activeKey: null,
  documentUrl: null,
  mimeType: 'application/pdf',
  fileName: 'Historial_Pagos.pdf',
  title: 'Vista previa de documento',
  description: undefined,
  loadingMessage: 'Generando documento PDF...',
  errorMessage: null
};

export interface UseHistoryInvoicePdfPreviewResult
  extends HistoryInvoicePdfPreviewState {
  openSinglePreview: (
    invoice: PendingReading,
    parentGroup?: ClientHistoryInvoiceGroup,
    rowKey?: string
  ) => Promise<void>;
  openGlobalPreview: (
    groups: readonly ClientHistoryInvoiceGroup[]
  ) => Promise<void>;
  closePreview: () => void;
  openInNewTab: () => void;
}

/**
 * useHistoryInvoicePdfPreview
 *
 * Layer: Presentation (Clean Architecture)
 * SOLID:
 * - SRP: Owns `DocumentPreviewModal` state for single-row and global history
 *        PDF generation, race-condition cancellation, and `blob:` URL revocation.
 * - DIP: Accepts an injectable `HistoryInvoicePdfBlobGenerator` port (defaults
 *        to `ClientPendingBillsPdfGenerator`) and delegates generation to
 *        `GenerateHistoryInvoicePdfPreviewUseCase`.
 */
export function useHistoryInvoicePdfPreview(
  pdfGeneratorOverride?: HistoryInvoicePdfBlobGenerator
): UseHistoryInvoicePdfPreviewResult {
  const generatePreviewUseCase = useMemo(
    () =>
      new GenerateHistoryInvoicePdfPreviewUseCase(
        pdfGeneratorOverride ?? new ClientPendingBillsPdfGenerator()
      ),
    [pdfGeneratorOverride]
  );

  const [state, setState] =
    useState<HistoryInvoicePdfPreviewState>(INITIAL_STATE);

  const activeBlobUrlRef = useRef<string | null>(null);
  const requestSeqRef = useRef(0);

  const revokeActiveBlobUrl = useCallback(() => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
      revokeActiveBlobUrl();
    };
  }, [revokeActiveBlobUrl]);

  const closePreview = useCallback(() => {
    requestSeqRef.current += 1;
    revokeActiveBlobUrl();
    setState(INITIAL_STATE);
  }, [revokeActiveBlobUrl]);

  const executePreview = useCallback(
    async (
      request: HistoryInvoicePdfPreviewRequest,
      activeKey: string,
      initialMeta: {
        title: string;
        description?: string;
        fileName: string;
        loadingMessage: string;
      }
    ): Promise<void> => {
      const seq = requestSeqRef.current + 1;
      requestSeqRef.current = seq;
      revokeActiveBlobUrl();

      setState({
        isOpen: true,
        isLoading: true,
        activeKey,
        documentUrl: null,
        mimeType: 'application/pdf',
        fileName: initialMeta.fileName,
        title: initialMeta.title,
        description: initialMeta.description,
        loadingMessage: initialMeta.loadingMessage,
        errorMessage: null
      });

      try {
        const result = await generatePreviewUseCase.execute(request);

        if (requestSeqRef.current !== seq) {
          URL.revokeObjectURL(result.blobUrl);
          return;
        }

        activeBlobUrlRef.current = result.blobUrl;

        setState((prev) => ({
          ...prev,
          isLoading: false,
          documentUrl: result.blobUrl,
          mimeType: result.mimeType,
          fileName: result.fileName,
          title: result.title,
          description: result.description,
          errorMessage: null
        }));
      } catch (err: unknown) {
        if (requestSeqRef.current !== seq) return;

        const message =
          err instanceof Error && err.message.trim()
            ? err.message
            : 'No se pudo generar la vista previa del PDF.';

        setState((prev) => ({
          ...prev,
          isLoading: false,
          documentUrl: null,
          errorMessage: message
        }));
      }
    },
    [generatePreviewUseCase, revokeActiveBlobUrl]
  );

  const openSinglePreview = useCallback(
    async (
      invoice: PendingReading,
      parentGroup?: ClientHistoryInvoiceGroup,
      rowKey?: string
    ): Promise<void> => {
      const key =
        rowKey ??
        `${invoice.incomeCode}-${invoice.cadastralKey}-${invoice.year}-${invoice.month}`;
      const clientName =
        `${invoice.name || ''} ${invoice.lastName || ''}`.trim() ||
        parentGroup?.clientName ||
        '';

      await executePreview(
        { scope: 'single', invoice, parentGroup },
        key,
        {
          title: `Vista Previa — Factura ${invoice.month}-${invoice.year}`,
          description: clientName
            ? `${clientName} · Clave ${invoice.cadastralKey}`
            : `Clave ${invoice.cadastralKey}`,
          fileName: `Factura_${invoice.cadastralKey}_${invoice.month}_${invoice.year}.pdf`,
          loadingMessage: 'Generando vista previa de la factura...'
        }
      );
    },
    [executePreview]
  );

  const openGlobalPreview = useCallback(
    async (groups: readonly ClientHistoryInvoiceGroup[]): Promise<void> => {
      if (groups.length === 0) return;

      await executePreview(
        { scope: 'global', groups },
        GLOBAL_PREVIEW_KEY,
        {
          title: 'Vista Previa — Historial Completo de Pagos',
          description: `${groups.length} acometida(s)`,
          fileName: 'Historial_Pagos_Todos.pdf',
          loadingMessage: 'Generando vista previa del historial completo...'
        }
      );
    },
    [executePreview]
  );

  const openInNewTab = useCallback(() => {
    if (!state.documentUrl) return;
    window.open(state.documentUrl, '_blank', 'noopener,noreferrer');
  }, [state.documentUrl]);

  return {
    ...state,
    openSinglePreview,
    openGlobalPreview,
    closePreview,
    openInNewTab
  };
}
