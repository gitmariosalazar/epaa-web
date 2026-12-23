import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileCheck2,
  Image as ImageIcon,
  UploadCloud,
  X
} from 'lucide-react';
import './EvidenceDropzoneField.css';

export interface EvidenceDropzoneFieldProps {
  readonly files: readonly File[];
  readonly onChange: (files: File[]) => void;
  readonly title?: string;
  readonly subtitle?: string;
  readonly maxFiles?: number;
  readonly accept?: string;
  readonly disabled?: boolean;
}

/**
 * Reusable controlled dropzone component for photographic and PDF field
 * evidence (SRP + OCP + Light/Dark adaptable).
 */
export const EvidenceDropzoneField: React.FC<EvidenceDropzoneFieldProps> = ({
  files,
  onChange,
  title = 'Evidencias fotográficas del trabajo',
  subtitle = 'Adjunta fotos o documentos que respalden la inspección/instalación antes de completar la OT.',
  maxFiles = 10,
  accept = 'image/*,application/pdf',
  disabled = false
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [limitError, setLimitError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previews = useMemo(
    () =>
      files.map((file) =>
        file.type.startsWith('image/') ? URL.createObjectURL(file) : ''
      ),
    [files]
  );

  useEffect(() => {
    return () => {
      previews.forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [previews]);

  const handleFilesSelected = (incoming: FileList | File[]) => {
    if (disabled) return;
    const list = Array.from(incoming);
    if (list.length === 0) return;

    if (files.length + list.length > maxFiles) {
      setLimitError(`Máximo ${maxFiles} archivos de evidencia a la vez.`);
      return;
    }

    setLimitError(null);
    onChange([...files, ...list]);
  };

  const handleRemoveFile = (index: number) => {
    if (disabled) return;
    setLimitError(null);
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div className="evidence-dropzone">
      <div className="evidence-dropzone__header">
        <div className="evidence-dropzone__title-wrap">
          <ImageIcon size={15} className="evidence-dropzone__title-icon" />
          <span className="evidence-dropzone__title">{title}</span>
        </div>
        {files.length > 0 && (
          <span className="evidence-dropzone__badge">
            {files.length} archivo{files.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {subtitle && <p className="evidence-dropzone__subtitle">{subtitle}</p>}

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        className={`evidence-dropzone__area ${isDragging ? 'is-dragging' : ''} ${disabled ? 'is-disabled' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!disabled && e.dataTransfer.files?.length) {
            handleFilesSelected(e.dataTransfer.files);
          }
        }}
        onClick={() => {
          if (!disabled) fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <UploadCloud size={24} className="evidence-dropzone__icon" />
        <div className="evidence-dropzone__text">
          <strong>Haz clic para seleccionar</strong> o arrastra tus archivos aquí
        </div>
        <span className="evidence-dropzone__hint">
          JPG, PNG, PDF hasta 10 MB (máximo {maxFiles} archivos)
        </span>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={accept}
          disabled={disabled}
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files) {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </div>

      {limitError && (
        <span className="evidence-dropzone__error" role="alert">
          {limitError}
        </span>
      )}

      {files.length > 0 && (
        <div className="evidence-dropzone__grid">
          {files.map((file, idx) => {
            const preview = previews[idx];
            return (
              <div
                key={`${file.name}-${file.size}-${idx}`}
                className="evidence-dropzone__item"
              >
                {preview ? (
                  <img
                    src={preview}
                    alt={file.name}
                    className="evidence-dropzone__thumb"
                  />
                ) : (
                  <div className="evidence-dropzone__doc">
                    <FileCheck2 size={22} color="#3b82f6" />
                    <span className="evidence-dropzone__doc-name">
                      {file.name}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  className="evidence-dropzone__remove"
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveFile(idx);
                  }}
                  title="Quitar archivo"
                  aria-label={`Quitar ${file.name}`}
                >
                  <X size={12} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
