import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { GetCategorizedDocumentDossierUseCase } from '../../application/usecases/GetCategorizedDocumentDossierUseCase';
import type {
  CategorizedDocumentDossier,
  DocumentCategoryCode,
  DossierCategoryGroup,
  DossierDocumentItem
} from '../../domain/models/CategorizedDocumentDossier';
import {
  filterDossierCategories,
  resolveDossierDocumentAccess,
  type DossierStatusFilterBucket
} from '../../domain/policies/DossierFilterPolicy';
import { DossierRepositoryImpl } from '../../infrastructure/repositories/DossierRepositoryImpl';
import { useDocumentDownload } from './useDocumentDownload';
import { useDocumentPreview } from './useDocumentPreview';

export interface CategorizedDossierViewModelDependencies {
  readonly getDossierUseCase?: GetCategorizedDocumentDossierUseCase;
}

interface DossierLoadState {
  readonly loadedKey: string | null;
  readonly dossier: CategorizedDocumentDossier | null;
  readonly error: string | null;
}

const INITIAL_LOAD_STATE: DossierLoadState = {
  loadedKey: null,
  dossier: null,
  error: null
};

const getErrorMessage = (err: unknown, fallback: string): string =>
  err instanceof Error && err.message.trim() ? err.message : fallback;

/**
 * useCategorizedDossierViewModel — MVVM + SRP + DIP
 *
 * Orchestrates loading, flicker-free refresh, category/status/search filtering,
 * secure inline preview, and authorized download for the dedicated Categorized
 * Document Center (`SolicitudDocumentsDossierPage`). Zero `any`.
 */
export const useCategorizedDossierViewModel = (
  solicitudIdOrNumber: string,
  dependencies?: CategorizedDossierViewModelDependencies
) => {
  const [getDossierUseCase] = useState(
    () =>
      dependencies?.getDossierUseCase ??
      new GetCategorizedDocumentDossierUseCase(new DossierRepositoryImpl())
  );

  const [loadState, setLoadState] =
    useState<DossierLoadState>(INITIAL_LOAD_STATE);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<
    DocumentCategoryCode | 'ALL'
  >('ALL');
  const [selectedStatusBucket, setSelectedStatusBucket] =
    useState<DossierStatusFilterBucket>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activePreviewDoc, setActivePreviewDoc] =
    useState<DossierDocumentItem | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  const { download } = useDocumentDownload();

  const activePreviewAccess = useMemo(
    () =>
      activePreviewDoc
        ? resolveDossierDocumentAccess(activePreviewDoc)
        : { documentId: undefined, documentUrl: undefined },
    [activePreviewDoc]
  );

  const {
    blobUrl: previewBlobUrl,
    mimeType: previewMimeType,
    loading: previewLoading,
    error: previewError
  } = useDocumentPreview(
    activePreviewAccess.documentId,
    activePreviewAccess.documentUrl
  );

  const isMountedRef = useRef(true);
  const requestVersionRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!solicitudIdOrNumber) return;

    const currentVersion = ++requestVersionRef.current;

    const loadInitial = async () => {
      try {
        const result = await getDossierUseCase.execute(solicitudIdOrNumber);
        if (
          !isMountedRef.current ||
          requestVersionRef.current !== currentVersion
        ) {
          return;
        }
        setLoadState({
          loadedKey: solicitudIdOrNumber,
          dossier: result,
          error: null
        });
      } catch (err: unknown) {
        if (
          !isMountedRef.current ||
          requestVersionRef.current !== currentVersion
        ) {
          return;
        }
        setLoadState({
          loadedKey: solicitudIdOrNumber,
          dossier: null,
          error: getErrorMessage(
            err,
            'No se pudo cargar el expediente documental.'
          )
        });
      }
    };

    void loadInitial();
  }, [getDossierUseCase, solicitudIdOrNumber]);

  const isCurrentLoaded =
    Boolean(solicitudIdOrNumber) && loadState.loadedKey === solicitudIdOrNumber;
  const isLoading = Boolean(solicitudIdOrNumber) && !isCurrentLoaded;
  const dossier = isCurrentLoaded ? loadState.dossier : null;
  const error = isCurrentLoaded ? loadState.error : null;

  const refresh = useCallback(async () => {
    if (!solicitudIdOrNumber) return;
    const currentVersion = ++requestVersionRef.current;
    setIsRefreshing(true);
    try {
      const result = await getDossierUseCase.execute(solicitudIdOrNumber);
      if (
        !isMountedRef.current ||
        requestVersionRef.current !== currentVersion
      ) {
        return;
      }
      setLoadState({
        loadedKey: solicitudIdOrNumber,
        dossier: result,
        error: null
      });
    } catch (err: unknown) {
      if (
        !isMountedRef.current ||
        requestVersionRef.current !== currentVersion
      ) {
        return;
      }
      MessageToastCustom(
        'error',
        'Error al actualizar',
        getErrorMessage(err, 'No se pudo actualizar el expediente documental.')
      );
    } finally {
      if (
        isMountedRef.current &&
        requestVersionRef.current === currentVersion
      ) {
        setIsRefreshing(false);
      }
    }
  }, [getDossierUseCase, solicitudIdOrNumber]);

  const filteredCategories: readonly DossierCategoryGroup[] = useMemo(() => {
    if (!dossier) return [];
    return filterDossierCategories(dossier.categories, {
      category: selectedCategory,
      statusBucket: selectedStatusBucket,
      searchQuery
    });
  }, [dossier, searchQuery, selectedCategory, selectedStatusBucket]);

  const visibleDocumentsCount = useMemo(
    () =>
      filteredCategories.reduce(
        (acc, category) => acc + category.documents.length,
        0
      ),
    [filteredCategories]
  );

  const handleOpenPreview = useCallback((doc: DossierDocumentItem) => {
    if (!doc.fileUrl?.trim()) return;
    setActivePreviewDoc(doc);
  }, []);

  const handleClosePreview = useCallback(() => {
    setActivePreviewDoc(null);
  }, []);

  const handleDownloadDocument = useCallback(
    async (doc: DossierDocumentItem) => {
      if (!doc.fileUrl?.trim()) return;
      const access = resolveDossierDocumentAccess(doc);
      const baseName = (doc.fileName || doc.documentCode || 'documento')
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_');

      setDownloadingDocId(doc.id);
      try {
        await download(access.documentId, access.documentUrl, baseName);
      } finally {
        if (isMountedRef.current) {
          setDownloadingDocId(null);
        }
      }
    },
    [download]
  );

  const handleClearFilters = useCallback(() => {
    setSelectedCategory('ALL');
    setSelectedStatusBucket('ALL');
    setSearchQuery('');
  }, []);

  return {
    state: {
      dossier,
      filteredCategories,
      visibleDocumentsCount,
      isLoading,
      isRefreshing,
      error,
      selectedCategory,
      selectedStatusBucket,
      searchQuery,
      activePreviewDoc,
      previewBlobUrl,
      previewMimeType,
      previewLoading,
      previewError,
      downloadingDocId
    },
    setters: {
      setSelectedCategory,
      setSelectedStatusBucket,
      setSearchQuery
    },
    handlers: {
      refresh,
      handleOpenPreview,
      handleClosePreview,
      handleDownloadDocument,
      handleClearFilters
    }
  };
};
