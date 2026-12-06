/**
 * useDocumentValidationState
 *
 * SRP: Pure presentation state hook for document selection, validation drafts,
 *      audit comment, dirty tracking, and validation rules. Zero I/O.
 */
import { useCallback, useMemo, useState } from 'react';
import { normalizeDocumentValidationStatus } from '../statusConfig';
import type {
  DocumentDecisionDraft,
  DocumentValidationDecisionInput,
  DocumentValidationFullDecisionInput,
  DocumentValidationStatus,
  DocumentValidationStatusCounts,
  ValidationDocumentItem
} from '../types';

interface UseDocumentValidationStateParams {
  documents: readonly ValidationDocumentItem[];
  initialDocumentId?: string;
  requireAllDecided: boolean;
  includePendingInSubmit: boolean;
  clearObservationOnApprove: boolean;
}

export interface UseDocumentValidationStateResult {
  activeIdx: number;
  activeDoc: ValidationDocumentItem | null;
  activeDecision: DocumentDecisionDraft;
  decisions: Record<string, DocumentDecisionDraft>;
  generalComment: string;
  hasChanges: boolean;
  hasErrors: boolean;
  hasPending: boolean;
  decidedCount: number;
  statusCounts: DocumentValidationStatusCounts;
  canSubmit: boolean;
  setActiveIdx: React.Dispatch<React.SetStateAction<number>>;
  setGeneralComment: (value: string) => void;
  setStatusForActive: (status: DocumentValidationStatus) => void;
  setObservationForActive: (observation: string) => void;
  approveAll: () => void;
  isDocumentEdited: (doc: ValidationDocumentItem) => boolean;
  buildSubmitDecisions: () => DocumentValidationDecisionInput[];
  buildAllSubmitDecisions: () => DocumentValidationFullDecisionInput[];
  findFirstInvalidDocumentIndex: () => number;
}

function buildInitialDrafts(
  documents: readonly ValidationDocumentItem[]
): Record<string, DocumentDecisionDraft> {
  const initial: Record<string, DocumentDecisionDraft> = {};
  for (const doc of documents) {
    initial[doc.id] = {
      status: normalizeDocumentValidationStatus(doc.status),
      observation: doc.observation ?? ''
    };
  }
  return initial;
}

export function useDocumentValidationState({
  documents,
  initialDocumentId,
  requireAllDecided,
  includePendingInSubmit,
  clearObservationOnApprove
}: UseDocumentValidationStateParams): UseDocumentValidationStateResult {
  const [activeIdx, setActiveIdx] = useState<number>(() => {
    if (initialDocumentId) {
      const idx = documents.findIndex((doc) => doc.id === initialDocumentId);
      if (idx !== -1) return idx;
    }
    return 0;
  });

  const [decisions, setDecisions] = useState<
    Record<string, DocumentDecisionDraft>
  >(() => buildInitialDrafts(documents));

  const [generalComment, setGeneralComment] = useState('');

  const safeActiveIdx = Math.min(activeIdx, Math.max(documents.length - 1, 0));
  const activeDoc = documents[safeActiveIdx] ?? null;

  const activeDecision = useMemo<DocumentDecisionDraft>(() => {
    if (!activeDoc) {
      return { status: 'PENDIENTE', observation: '' };
    }
    return (
      decisions[activeDoc.id] ?? {
        status: normalizeDocumentValidationStatus(activeDoc.status),
        observation: activeDoc.observation ?? ''
      }
    );
  }, [activeDoc, decisions]);

  const isDocumentEdited = useCallback(
    (doc: ValidationDocumentItem): boolean => {
      const current = decisions[doc.id];
      if (!current) return false;
      const expectedStatus = normalizeDocumentValidationStatus(doc.status);
      const expectedObservation = doc.observation ?? '';
      return (
        current.status !== expectedStatus ||
        current.observation !== expectedObservation
      );
    },
    [decisions]
  );

  const hasChanges = useMemo(() => {
    const hasDocChange = documents.some((doc) => isDocumentEdited(doc));
    return hasDocChange || generalComment.trim().length > 0;
  }, [documents, isDocumentEdited, generalComment]);

  const hasErrors = useMemo(() => {
    return documents.some((doc) => {
      const draft = decisions[doc.id];
      return draft?.status === 'RECHAZADO' && !draft.observation.trim();
    });
  }, [documents, decisions]);

  const hasPending = useMemo(() => {
    return documents.some((doc) => {
      const draft = decisions[doc.id];
      return !draft || draft.status === 'PENDIENTE';
    });
  }, [documents, decisions]);

  const statusCounts = useMemo<DocumentValidationStatusCounts>(() => {
    let approved = 0;
    let rejected = 0;
    let pending = 0;
    for (const doc of documents) {
      const st =
        decisions[doc.id]?.status ??
        normalizeDocumentValidationStatus(doc.status);
      if (st === 'APROBADO') approved += 1;
      else if (st === 'RECHAZADO') rejected += 1;
      else pending += 1;
    }
    return { approved, rejected, pending };
  }, [documents, decisions]);

  const decidedCount = statusCounts.approved + statusCounts.rejected;

  const canSubmit = useMemo(() => {
    if (!hasChanges || hasErrors) return false;
    if (!includePendingInSubmit && decidedCount === 0) return false;
    if (requireAllDecided && hasPending) return false;
    return true;
  }, [
    hasChanges,
    hasErrors,
    includePendingInSubmit,
    decidedCount,
    requireAllDecided,
    hasPending
  ]);

  const setStatusForActive = useCallback(
    (status: DocumentValidationStatus) => {
      if (!activeDoc) return;
      setDecisions((prev) => {
        const current = prev[activeDoc.id] ?? {
          status: normalizeDocumentValidationStatus(activeDoc.status),
          observation: activeDoc.observation ?? ''
        };
        return {
          ...prev,
          [activeDoc.id]: {
            status,
            observation:
              clearObservationOnApprove && status !== 'RECHAZADO'
                ? ''
                : current.observation
          }
        };
      });
    },
    [activeDoc, clearObservationOnApprove]
  );

  const setObservationForActive = useCallback(
    (observation: string) => {
      if (!activeDoc) return;
      setDecisions((prev) => {
        const current = prev[activeDoc.id] ?? {
          status: normalizeDocumentValidationStatus(activeDoc.status),
          observation: activeDoc.observation ?? ''
        };
        return {
          ...prev,
          [activeDoc.id]: {
            ...current,
            observation
          }
        };
      });
    },
    [activeDoc]
  );

  const approveAll = useCallback(() => {
    setDecisions((prev) => {
      const next: Record<string, DocumentDecisionDraft> = {};
      for (const doc of documents) {
        const current = prev[doc.id];
        next[doc.id] = {
          status: 'APROBADO',
          observation: clearObservationOnApprove
            ? ''
            : (current?.observation ?? doc.observation ?? '')
        };
      }
      return next;
    });
  }, [documents, clearObservationOnApprove]);

  const findFirstInvalidDocumentIndex = useCallback((): number => {
    return documents.findIndex((doc) => {
      const draft = decisions[doc.id];
      return draft?.status === 'RECHAZADO' && !draft.observation.trim();
    });
  }, [documents, decisions]);

  const buildSubmitDecisions = useCallback((): DocumentValidationDecisionInput[] => {
    const result: DocumentValidationDecisionInput[] = [];
    for (const doc of documents) {
      const draft = decisions[doc.id];
      if (!draft || draft.status === 'PENDIENTE') continue;
      result.push({
        documentId: doc.id,
        validationStatus: draft.status,
        observation: draft.observation.trim() || undefined
      });
    }
    return result;
  }, [documents, decisions]);

  const buildAllSubmitDecisions =
    useCallback((): DocumentValidationFullDecisionInput[] => {
      return documents.map((doc) => {
        const draft = decisions[doc.id] ?? {
          status: normalizeDocumentValidationStatus(doc.status),
          observation: doc.observation ?? ''
        };
        return {
          documentId: doc.id,
          validationStatus: draft.status,
          observation:
            draft.status === 'RECHAZADO'
              ? draft.observation.trim() || undefined
              : clearObservationOnApprove
                ? undefined
                : draft.observation.trim() || undefined
        };
      });
    }, [documents, decisions, clearObservationOnApprove]);

  return {
    activeIdx: safeActiveIdx,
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
  };
}
