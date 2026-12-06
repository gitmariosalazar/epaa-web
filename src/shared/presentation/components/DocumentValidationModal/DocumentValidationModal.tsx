/**
 * DocumentValidationModal
 *
 * Reusable 3-column document preview & validation workbench matching
 * SolicitudDocumentPreviewModal's visual design.
 *
 * Clean Architecture & SOLID:
 * - SRP: Orchestrates Modal shell + Sidebar + PreviewPane + ValidationPanel;
 *        state and preview/download logic are delegated to dedicated hooks.
 * - OCP: Extensible via props (quickObservations, allowApproveAll, showGeneralComment,
 *        requireAllDecided, headerColor) without modifying internals.
 * - DIP: Consumes abstract `resolvePreview` and `onSubmitValidation` callbacks —
 *        zero coupling to any module repository or context.
 */
import React, { useState } from 'react';
import { FileText } from 'lucide-react';
import { Modal } from '../Modal/Modal';
import { useDocumentValidationState } from './hooks/useDocumentValidationState';
import { useDocumentPreviewLoader } from './hooks/useDocumentPreviewLoader';
import { DocumentValidationSidebar } from './DocumentValidationSidebar';
import { DocumentValidationPreviewPane } from './DocumentValidationPreviewPane';
import { DocumentValidationPanel } from './DocumentValidationPanel';
import { DEFAULT_QUICK_OBSERVATIONS } from './statusConfig';
import type { DocumentValidationModalProps } from './types';
import './DocumentValidationModal.css';

type DocumentValidationModalContentProps = Omit<
  DocumentValidationModalProps,
  'isOpen' | 'onClose' | 'title' | 'subtitle' | 'headerColor'
>;

const DocumentValidationModalContent: React.FC<
  DocumentValidationModalContentProps
> = ({
  documents,
  canValidate,
  initialDocumentId,
  quickObservations = DEFAULT_QUICK_OBSERVATIONS,
  allowApproveAll = false,
  allowPendingOption = false,
  includePendingInSubmit = false,
  showStatusCounts = false,
  showGeneralComment = false,
  generalCommentLabel = 'Observación general (opcional)',
  generalCommentPlaceholder = 'Comentario de auditoría para el expediente...',
  requireAllDecided = false,
  clearObservationOnApprove = false,
  resolvePreview,
  onSubmitValidation
}) => {
  const [isSaving, setIsSaving] = useState(false);

  const {
    activeIdx,
    activeDoc,
    activeDecision,
    decisions,
    generalComment,
    hasChanges,
    hasErrors,
    hasPending,
    decidedCount,
    statusCounts,
    canSubmit,
    setActiveIdx,
    setGeneralComment,
    setStatusForActive,
    setObservationForActive,
    approveAll,
    isDocumentEdited,
    buildSubmitDecisions,
    buildAllSubmitDecisions,
    findFirstInvalidDocumentIndex
  } = useDocumentValidationState({
    documents,
    initialDocumentId,
    requireAllDecided,
    includePendingInSubmit,
    clearObservationOnApprove
  });

  const {
    previewUrl,
    previewMimeType,
    loadingPreview,
    previewError,
    isDownloading,
    downloadActiveDocument
  } = useDocumentPreviewLoader(activeDoc, resolvePreview);

  const handleSave = async () => {
    if (isSaving) return;

    const firstInvalidIdx = findFirstInvalidDocumentIndex();
    if (firstInvalidIdx !== -1) {
      setActiveIdx(firstInvalidIdx);
      return;
    }

    if (!canSubmit) return;

    const payloadDecisions = buildSubmitDecisions();
    const allDecisions = buildAllSubmitDecisions();
    if (!includePendingInSubmit && payloadDecisions.length === 0) return;

    setIsSaving(true);
    try {
      await onSubmitValidation({
        decisions: payloadDecisions,
        allDecisions,
        generalComment: generalComment.trim() || undefined
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!activeDoc) return null;

  return (
    <div className="dvm-layout">
      <DocumentValidationSidebar
        documents={documents}
        activeIdx={activeIdx}
        decisions={decisions}
        isDocumentEdited={isDocumentEdited}
        onSelectIndex={setActiveIdx}
      />

      <DocumentValidationPreviewPane
        activeDoc={activeDoc}
        activeDecision={activeDecision}
        activeIdx={activeIdx}
        totalDocuments={documents.length}
        previewUrl={previewUrl}
        previewMimeType={previewMimeType}
        loadingPreview={loadingPreview}
        previewError={previewError}
        isDownloading={isDownloading}
        onDownload={() => void downloadActiveDocument()}
        onPrev={() => setActiveIdx((idx) => Math.max(idx - 1, 0))}
        onNext={() =>
          setActiveIdx((idx) => Math.min(idx + 1, documents.length - 1))
        }
      />

      {canValidate && (
        <DocumentValidationPanel
          documentTitle={activeDoc.title}
          activeDecision={activeDecision}
          quickObservations={quickObservations}
          allowApproveAll={allowApproveAll}
          allowPendingOption={allowPendingOption}
          showStatusCounts={showStatusCounts}
          statusCounts={statusCounts}
          showGeneralComment={showGeneralComment}
          generalComment={generalComment}
          generalCommentLabel={generalCommentLabel}
          generalCommentPlaceholder={generalCommentPlaceholder}
          hasChanges={hasChanges}
          hasErrors={hasErrors}
          hasPending={hasPending}
          requireAllDecided={requireAllDecided}
          includePendingInSubmit={includePendingInSubmit}
          decidedCount={decidedCount}
          canSubmit={canSubmit}
          isSaving={isSaving}
          onStatusChange={setStatusForActive}
          onObservationChange={setObservationForActive}
          onGeneralCommentChange={setGeneralComment}
          onApproveAll={approveAll}
          onSave={() => void handleSave()}
        />
      )}
    </div>
  );
};

export const DocumentValidationModal: React.FC<DocumentValidationModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  headerColor = 'indigo',
  documents,
  ...contentProps
}) => {
  const shouldOpen = isOpen && documents.length > 0;

  return (
    <Modal
      isOpen={shouldOpen}
      onClose={onClose}
      title={title}
      description={subtitle}
      icon={<FileText size={20} color="#ffffff" />}
      headerColor={headerColor}
      size="full"
    >
      {shouldOpen && (
        <DocumentValidationModalContent
          documents={documents}
          {...contentProps}
        />
      )}
    </Modal>
  );
};
