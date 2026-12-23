import React from 'react';
import { useDocumentPreview } from '@/modules/documents/presentation/hooks/useDocumentPreview';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal/DocumentPreviewModal';

export interface SignedInspectionReportPreviewModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly signedReportUrl: string | null | undefined;
  readonly solicitudNumero: string;
}

/**
 * SignedInspectionReportPreviewModal
 *
 * SRP: Thin presentation wrapper that resolves the authenticated blob URL
 *      via `useDocumentPreview` and delegates rendering to `DocumentPreviewModal`.
 */
export const SignedInspectionReportPreviewModal: React.FC<
  SignedInspectionReportPreviewModalProps
> = ({ isOpen, onClose, signedReportUrl, solicitudNumero }) => {
  const activeUrl = isOpen ? (signedReportUrl ?? undefined) : undefined;
  const { blobUrl, mimeType, loading, error } = useDocumentPreview(
    undefined,
    activeUrl
  );

  const safeCode = (solicitudNumero || 'solicitud').replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );

  return (
    <DocumentPreviewModal
      isOpen={isOpen}
      onClose={onClose}
      documentUrl={blobUrl}
      mimeType={mimeType}
      isLoading={loading}
      loadingMessage="Cargando informe PDF firmado..."
      errorMessage={error}
      title="Informe Técnico / Solicitud PDF Firmado"
      description={`Solicitud ${solicitudNumero} · Documento con firmas departamentales`}
      fileName={`informe-epaa-serv-firmado-${safeCode}.pdf`}
      onOpenExternal={
        blobUrl ? () => window.open(blobUrl, '_blank', 'noopener,noreferrer') : undefined
      }
    />
  );
};
