import React, { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { DataList } from '@/shared/presentation/components/Table/DataList';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal';
import { ArrowUpDown } from 'lucide-react';
import type { OwnerHistoryEntryResponseDto } from '../../domain/dto/owner-process.dto';
import {
  buildOwnerKardexPreviewRequest,
  createOwnerKardexColumns
} from '../config/ownerKardexConfig';
import { useOwnerKardex } from '../hooks/useOwnerKardex';
import { useOwnerDocumentPreview } from '../hooks/useOwnerDocumentPreview';
import { OwnerKardexHeader } from '../components/OwnerKardexHeader';
import { OwnerKardexFiltersBar } from '../components/OwnerKardexFiltersBar';
import { CurrentOwnerSummaryCard } from '../components/CurrentOwnerSummaryCard';
import { OwnerKardexRow } from '../components/OwnerKardexRow';
import '../styles/OwnerProcess.css';
import '../styles/OwnerKardexPage.css';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';

/**
 * OwnerKardexPage
 *
 * Orchestrator page for querying the Current Owner + Historical Owner Kardex
 * (`public.propietario_acometida`) by connection or client ID.
 *
 * Clean Architecture & SOLID:
 * - SRP: Composes `PageLayout` (anchored `header` + `filters` + scrollable body),
 *        `CurrentOwnerSummaryCard`, `DataList`, and `DocumentPreviewModal` via
 *        dedicated hooks (`useOwnerKardex` and `useOwnerDocumentPreview`).
 * - OCP: Column descriptors, sort strategies, and preview mappers live in
 *        declarative config (`ownerKardexConfig.ts`).
 * - DIP: Zero direct repository or HTTP dependencies.
 */
export const OwnerKardexPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    mode,
    query,
    hasSearched,
    isLoading,
    error,
    currentOwner,
    entries,
    total,
    page,
    pageSize,
    isServerSidePagination,
    sortConfig,
    setMode,
    setQuery,
    submitSearch,
    clearSearch,
    refresh,
    setPage,
    toggleSort,
    setSort
  } = useOwnerKardex();

  const documentPreview = useOwnerDocumentPreview();
  const { openPreview } = documentPreview;

  const columns = useMemo(() => createOwnerKardexColumns(), []);

  const handleBack = useCallback(() => {
    navigate('/owner-process/list');
  }, [navigate]);

  const handlePreviewEntryDocument = useCallback(
    (entry: OwnerHistoryEntryResponseDto) => {
      const request = buildOwnerKardexPreviewRequest(entry);
      if (!request) return;
      void openPreview(request);
    },
    [openPreview]
  );

  const emptyMessage = hasSearched
    ? 'No existen registros históricos de titularidad para el criterio ingresado.'
    : 'Realice una búsqueda por acometida o cliente para visualizar el Kardex histórico.';

  const description = hasSearched
    ? 'Intente con otros criterios de búsqueda.'
    : 'Ingrese los datos requeridos para realizar la búsqueda.';

  return (
    <PageLayout
      className="op-kardex-layout"
      header={
        <OwnerKardexHeader
          total={total}
          hasSearched={hasSearched}
          isLoading={isLoading}
          onBack={handleBack}
          onRefresh={refresh}
        />
      }
      filters={
        <OwnerKardexFiltersBar
          mode={mode}
          query={query}
          hasSearched={hasSearched}
          isLoading={isLoading}
          onModeChange={setMode}
          onQueryChange={setQuery}
          onSubmit={submitSearch}
          onClear={clearSearch}
        />
      }
    >
      <div className="op-kardex-body">
        {error && (
          <EmptyState
            variant="error"
            message="Ocurrió un error"
            description={error}
          />
        )}

        {currentOwner && (
          <CurrentOwnerSummaryCard currentOwner={currentOwner} />
        )}

        <div className="op-kardex-board">
          {!isLoading && entries.length > 0 && (
            <div className="op-kardex-head" role="row">
              <button
                type="button"
                className={`op-kardex-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`op-kardex-head__btn ${sortConfig?.key === 'currentClientName' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('currentClientName')}
              >
                <span>Titular / Transferencia</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`op-kardex-head__btn ${sortConfig?.key === 'startDate' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('startDate')}
              >
                <span>Vigencia</span>
                <ArrowUpDown size={11} />
              </button>
              <span>Medidor / Lectura</span>
              <span>Respaldo / Observación</span>
              <button
                type="button"
                className={`op-kardex-head__btn ${sortConfig?.key === 'validityStatus' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('validityStatus')}
              >
                <span>Estado</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="op-kardex-head__action">Respaldo</span>
            </div>
          )}

          <DataList<OwnerHistoryEntryResponseDto>
            data={isLoading ? [] : entries}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <EmptyState message={emptyMessage} description={description} />
            }
            gridClassName="op-kardex-rows"
            containerClassName="op-kardex-datalist"
            fullHeight={true}
            pagination={true}
            serverSidePagination={isServerSidePagination}
            totalRecords={total}
            currentPage={isServerSidePagination ? page : undefined}
            pageSize={pageSize}
            onPageChange={isServerSidePagination ? setPage : undefined}
            showRowsPerPage={!isServerSidePagination}
            showColumnModal={true}
            showFilters={true}
            showTotalRecords={true}
            sortConfig={sortConfig}
            onSort={(key, direction) => setSort(String(key), direction)}
            renderItem={(entry) => (
              <OwnerKardexRow
                key={entry.ownerRecordId}
                entry={entry}
                onPreviewDocument={handlePreviewEntryDocument}
                isLoadingDocument={
                  documentPreview.isLoading &&
                  documentPreview.activeDocumentId === entry.documentId
                }
              />
            )}
          />
        </div>
      </div>

      <DocumentPreviewModal
        isOpen={documentPreview.isOpen}
        onClose={documentPreview.closePreview}
        documentUrl={documentPreview.documentUrl}
        title={documentPreview.title}
        description={documentPreview.description}
        fileName={documentPreview.fileName}
        mimeType={documentPreview.mimeType}
        isLoading={documentPreview.isLoading}
        isDownloading={documentPreview.isDownloading}
        loadingMessage="Cargando vista previa del documento..."
        errorMessage={documentPreview.errorMessage}
        onDownload={() => void documentPreview.downloadDocument()}
        onOpenExternal={documentPreview.openInNewTab}
      />
    </PageLayout>
  );
};
