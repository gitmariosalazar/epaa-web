import React, { useState } from 'react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Upload, X, FileText, AlertCircle, FilePenLine } from 'lucide-react';
import type {
  DocumentoAdjuntoResponse,
  RequestDetailByClientResponse
} from '../../../domain/models/Solicitud';
import { isOfficialCroquisDocument } from '../../../domain/policies/SolicitudDetailPolicy';
import { CorrectOfficialCroquisModal } from './CorrectOfficialCroquisModal';

interface SubmitCorrectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rejectedDocuments: DocumentoAdjuntoResponse[];
  onSubmitCorrections: (files: File[], documentIds: string[]) => Promise<void>;
  isSubmitting: boolean;
  solicitud?: RequestDetailByClientResponse | null;
}

export const SubmitCorrectionsModal: React.FC<SubmitCorrectionsModalProps> = ({
  isOpen,
  onClose,
  rejectedDocuments,
  onSubmitCorrections,
  isSubmitting,
  solicitud
}) => {
  // State maps documentId to File
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [croquisDocInEditor, setCroquisDocInEditor] =
    useState<DocumentoAdjuntoResponse | null>(null);

  const handleFileChange = (documentId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const newFile = e.target.files[0];
      setSelectedFiles((prev) => ({
        ...prev,
        [documentId]: newFile,
      }));
    }
  };

  const removeFile = (documentId: string) => {
    setSelectedFiles((prev) => {
      const next = { ...prev };
      delete next[documentId];
      return next;
    });
  };

  const handleSubmit = async () => {
    const filesArray: File[] = [];
    const documentIdsArray: string[] = [];

    rejectedDocuments.forEach((doc) => {
      if (selectedFiles[doc.id]) {
        filesArray.push(selectedFiles[doc.id]);
        documentIdsArray.push(doc.id);
      }
    });

    await onSubmitCorrections(filesArray, documentIdsArray);
  };

  const isFormValid = rejectedDocuments.every((doc) => !!selectedFiles[doc.id]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Subir Correcciones Pendientes"
      footer={
        <>
          <Button variant="outline" size='xs' onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            isLoading={isSubmitting}
            disabled={!isFormValid || isSubmitting}
            size='xs'
          >
            Enviar Todas las Correcciones
          </Button>
        </>
      }
    >
      <div className="p-4" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '1rem',
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          borderRadius: '8px',
          color: 'var(--text-primary)'
        }}>
          <AlertCircle size={20} color="var(--danger-color, #ef4444)" />
          <span style={{ fontSize: '0.875rem' }}>
            Por favor suba la corrección para cada uno de los siguientes documentos.
            Una vez que todos estén listos, podrá enviarlos a revisión.
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {rejectedDocuments.map((doc) => (
            <div
              key={doc.id}
              style={{
                background: 'var(--surface-hover)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={16} color="var(--primary-color)" />
                  <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                    {doc.descripcionAdicional?.trim() ||
                      `Requisito #${doc.tipodocumento}`}
                  </span>
                </div>
                {doc.observacion && (
                  <span style={{
                    fontSize: '0.75rem',
                    color: 'var(--danger-color, #ef4444)',
                    background: 'rgba(239, 68, 68, 0.1)',
                    padding: '0.2rem 0.5rem',
                    borderRadius: '4px'
                  }}>
                    Obs: {doc.observacion}
                  </span>
                )}
              </div>

              {selectedFiles[doc.id] ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem',
                  background: 'var(--surface)',
                  border: '1px solid var(--primary-color)',
                  borderRadius: '6px'
                }}>
                  <span style={{ fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {selectedFiles[doc.id].name}
                  </span>
                  <Button
                    variant="ghost"
                    size="xs"
                    color="error"
                    onClick={() => removeFile(doc.id)}
                    iconOnly
                  >
                    <X size={16} />
                  </Button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {solicitud && isOfficialCroquisDocument(doc) && (
                    <Button
                      type="button"
                      variant="primary"
                      size="xs"
                      leftIcon={<FilePenLine size={14} />}
                      onClick={() => setCroquisDocInEditor(doc)}
                    >
                      Rehacer Solicitud y Croquis Digitalmente aquí
                    </Button>
                  )}
                  <label style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1.25rem',
                    border: '1px dashed var(--border-color)',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: 'var(--surface)',
                    width: '100%',
                    boxSizing: 'border-box'
                  }}>
                    <input
                      type="file"
                      onChange={(e) => handleFileChange(doc.id, e)}
                      accept=".pdf,.png,.jpg,.jpeg"
                      style={{ display: 'none' }}
                    />
                    <Upload size={24} style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                    <span style={{ fontSize: '0.875rem', opacity: 0.8 }}>
                      {solicitud && isOfficialCroquisDocument(doc)
                        ? 'O haz clic aquí para subir directamente el PDF firmado'
                        : 'Haz clic para subir la corrección'}
                    </span>
                  </label>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {solicitud && croquisDocInEditor && (
        <CorrectOfficialCroquisModal
          isOpen={Boolean(croquisDocInEditor)}
          onClose={() => setCroquisDocInEditor(null)}
          solicitud={solicitud}
          document={croquisDocInEditor}
          confirmLabel="Adjuntar Croquis / Solicitud a las Correcciones"
          onConfirm={(correctedFile) => {
            setSelectedFiles((prev) => ({
              ...prev,
              [croquisDocInEditor.id]: correctedFile
            }));
            setCroquisDocInEditor(null);
          }}
        />
      )}
    </Modal>
  );
};
