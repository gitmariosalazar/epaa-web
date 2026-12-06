/**
 * useDocumentUploadCard
 *
 * SRP: Encapsulates file picker ref, drag-and-drop state, keyboard interaction,
 *      local validation state, and delegation to injected domain/infrastructure ports.
 * DIP: Depends on IDocumentFileValidator and ILocalFilePreviewService abstractions.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import type React from 'react';
import type { DocumentFileConstraints } from '@/shared/domain/models/DocumentUpload';
import type { IDocumentFileValidator } from '@/shared/domain/services/IDocumentFileValidator';
import type { ILocalFilePreviewService } from '@/shared/domain/services/ILocalFilePreviewService';
import {
  buildFileAcceptAttribute,
  formatAllowedExtensionsLabel,
  resolveDocumentFileConstraints
} from '@/shared/domain/utils/DocumentFileUtils';
import { defaultDocumentFileValidator } from '@/shared/application/usecases/ValidateDocumentFileUseCase';
import { browserLocalFilePreviewService } from '@/shared/infrastructure/services/BrowserLocalFilePreviewService';

export interface UseDocumentUploadCardParams {
  readonly allowedExtensions?: readonly string[];
  readonly maxSizeMb?: number;
  readonly file?: File | null;
  readonly disabled: boolean;
  readonly externalError?: string | null;
  readonly validator?: IDocumentFileValidator;
  readonly previewService?: ILocalFilePreviewService;
  readonly onSelectFile: (file: File) => void;
  readonly onRemoveFile: () => void;
  readonly onPreviewFile?: (file: File) => void;
  readonly onValidationError?: (message: string) => void;
}

export interface UseDocumentUploadCardResult {
  readonly inputRef: React.RefObject<HTMLInputElement | null>;
  readonly isDragging: boolean;
  readonly isUploaded: boolean;
  readonly acceptAttr: string;
  readonly formatsLabel: string;
  readonly maxSizeMb: number;
  readonly displayError: string | null;
  readonly handleInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  readonly handleDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  readonly handleDragLeave: (e: React.DragEvent<HTMLDivElement>) => void;
  readonly handleDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  readonly handleOpenPicker: () => void;
  readonly handleDropzoneKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  readonly handlePreview: () => void;
  readonly handleRemove: () => void;
}

export function useDocumentUploadCard({
  allowedExtensions,
  maxSizeMb,
  file,
  disabled,
  externalError,
  validator = defaultDocumentFileValidator,
  previewService = browserLocalFilePreviewService,
  onSelectFile,
  onRemoveFile,
  onPreviewFile,
  onValidationError
}: UseDocumentUploadCardParams): UseDocumentUploadCardResult {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const constraints = useMemo<DocumentFileConstraints>(
    () => resolveDocumentFileConstraints(allowedExtensions, maxSizeMb),
    [allowedExtensions, maxSizeMb]
  );

  const acceptAttr = useMemo(
    () => buildFileAcceptAttribute(constraints.allowedExtensions),
    [constraints.allowedExtensions]
  );

  const formatsLabel = useMemo(
    () => formatAllowedExtensionsLabel(constraints.allowedExtensions),
    [constraints.allowedExtensions]
  );

  const isUploaded = Boolean(file);
  const displayError = localError ?? externalError ?? null;

  const validateAndAttach = useCallback(
    (candidate: File) => {
      setLocalError(null);
      const result = validator.validate(candidate, constraints);

      if (!result.valid) {
        const message =
          result.errorMessage ?? 'El archivo seleccionado no es válido.';
        setLocalError(message);
        onValidationError?.(message);
        return;
      }

      onSelectFile(candidate);
    },
    [validator, constraints, onSelectFile, onValidationError]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const picked = e.target.files?.[0];
      if (picked && !disabled) {
        validateAndAttach(picked);
      }
      e.target.value = '';
    },
    [disabled, validateAndAttach]
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (!disabled) {
        setIsDragging(true);
      }
    },
    [disabled]
  );

  const handleDragLeave = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      if (
        e.relatedTarget instanceof Node &&
        e.currentTarget.contains(e.relatedTarget)
      ) {
        return;
      }
      setIsDragging(false);
    },
    []
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;
      const dropped = e.dataTransfer.files?.[0];
      if (dropped) {
        validateAndAttach(dropped);
      }
    },
    [disabled, validateAndAttach]
  );

  const handleOpenPicker = useCallback(() => {
    if (!disabled) {
      inputRef.current?.click();
    }
  }, [disabled]);

  const handleDropzoneKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleOpenPicker();
      }
    },
    [handleOpenPicker]
  );

  const handlePreview = useCallback(() => {
    if (!file || disabled) return;
    if (onPreviewFile) {
      onPreviewFile(file);
      return;
    }
    previewService.preview(file);
  }, [file, disabled, onPreviewFile, previewService]);

  const handleRemove = useCallback(() => {
    if (disabled) return;
    setLocalError(null);
    onRemoveFile();
  }, [disabled, onRemoveFile]);

  return {
    inputRef,
    isDragging,
    isUploaded,
    acceptAttr,
    formatsLabel,
    maxSizeMb: constraints.maxSizeMb,
    displayError,
    handleInputChange,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleOpenPicker,
    handleDropzoneKeyDown,
    handlePreview,
    handleRemove
  };
}
