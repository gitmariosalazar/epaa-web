import React from 'react';
import { ClipboardList, FolderOpen, FileText, Upload } from 'lucide-react';
import { Card } from '@/shared/presentation/components/Card/Card';
import { Button } from '@/shared/presentation/components/Button/Button';
import type {
  DocumentoAdjuntoResponse,
  RequestDetailByClientResponse
} from '../../../domain/models/Solicitud';
import { getRejectedDocuments } from '../../../domain/policies/SolicitudDetailPolicy';
import { SolicitudDocRow } from './SolicitudDocRow';

interface SolicitudDocsCardProps {
  solicitud: RequestDetailByClientResponse;
  setDocsOpen: (open: boolean) => void;
  setSelectedDocId: (id: string) => void;
  onFileReplace?: (docId: string, file: File, documentTypeId: number) => void;
  onOpenCroquisCorrection?: (doc: DocumentoAdjuntoResponse) => void;
  uploadingDocId?: string | null;
  onBulkCorrectionsClick?: () => void;
  onOpenDossier?: () => void;
}

export const SolicitudDocsCard: React.FC<SolicitudDocsCardProps> = ({
  solicitud,
  setDocsOpen,
  setSelectedDocId,
  onFileReplace,
  onOpenCroquisCorrection,
  uploadingDocId,
  onBulkCorrectionsClick,
  onOpenDossier
}) => {
  const hasDocs = solicitud.documentos?.length > 0;
  const hasRejectedDocs = getRejectedDocuments(solicitud.documentos).length > 0;

  return (
    <Card className="sol-detail-card">
      <div className="sol-detail-card__title-row">
        <ClipboardList size={18} className="sol-detail-card__title-icon" />
        <h3 className="sol-detail-card__title">
          Requisitos y Documentos Adjuntos
        </h3>
        <div
          style={{
            marginLeft: 'auto',
            display: 'flex',
            gap: '0.5rem',
            flexWrap: 'wrap'
          }}
        >
          {onOpenDossier && (
            <Button
              variant="dashed"
              size="xs"
              leftIcon={<FolderOpen size={14} />}
              onClick={onOpenDossier}
            >
              Ver Categorizados
            </Button>
          )}
          {hasDocs && hasRejectedDocs && onBulkCorrectionsClick && (
            <Button
              variant="primary"
              size="xs"
              leftIcon={<Upload size={14} />}
              onClick={onBulkCorrectionsClick}
            >
              Subir Documentos Rechazados
            </Button>
          )}
          {hasDocs && (
            <Button
              variant="outline"
              size="xs"
              leftIcon={<FolderOpen size={14} />}
              onClick={() => setDocsOpen(true)}
            >
              Visor Completo
            </Button>
          )}
        </div>
      </div>
      {!hasDocs ? (
        <div className="sol-detail-no-docs">
          <FileText size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
          <p>No se encontraron documentos registrados para esta solicitud.</p>
        </div>
      ) : (
        <div className="sol-detail-docs-list">
          {solicitud.documentos.map((doc) => (
            <SolicitudDocRow
              key={doc.id}
              doc={doc}
              uploadingDocId={uploadingDocId}
              onFileReplace={onFileReplace}
              onOpenCroquisCorrection={onOpenCroquisCorrection}
              onClick={() => {
                setSelectedDocId(doc.id);
                setDocsOpen(true);
              }}
            />
          ))}
        </div>
      )}
    </Card>
  );
};
