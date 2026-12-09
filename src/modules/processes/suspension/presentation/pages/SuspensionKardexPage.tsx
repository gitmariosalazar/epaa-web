import React, { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { DataList } from '@/shared/presentation/components/Table/DataList';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal';
import { AlertTriangle, ArrowUpDown } from 'lucide-react';
import type { SuspensionHistoryEntryResponseDto } from '../../domain/dto/suspension-process.dto';
import { createSuspensionKardexColumns } from '../config/suspensionKardexConfig';
import { useSuspensionKardex } from '../hooks/useSuspensionKardex';
import {
  buildKardexEntryPreviewRequest,
  useSuspensionDocumentPreview
} from '../hooks/useSuspensionDocumentPreview';
import { SuspensionKardexHeader } from '../components/SuspensionKardexHeader';
import { SuspensionKardexFiltersBar } from '../components/SuspensionKardexFiltersBar';
import { SuspensionKardexRow } from '../components/SuspensionKardexRow';
import '../styles/SuspensionProcess.css';
import '../styles/SuspensionKardexPage.css';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';

/**
 * SuspensionKardexPage
 *
 * Orchestrator page for the Kardex Histórico de Suspensiones.
 *
 * Clean Architecture & SOLID:
 * - SRP: Composes `PageLayout` (anchored `header` + `filters` + scrollable body),
 *        `DataList` (server-side pagination, sort, filters, column modal), and
 *        `DocumentPreviewModal` via dedicated hooks (`useSuspensionKardex` and
 *        `useSuspensionDocumentPreview`).
 * - OCP: Column metadata, filter catalogs, and sort rules live in declarative config.
 * - DIP: Zero direct repository or HTTP dependencies.
 */
export const SuspensionKardexPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    entries,
    total,
    page,
    pageSize,
    isLoading,
    error,
    draftFilters,
    hasCustomFilters,
    sortConfig,
    setConnectionFilterDraft,
    setClientFilterDraft,
    setTypeFilter,
    applyFilters,
    resetFilters,
    refresh,
    setPage,
    toggleSort,
    setSort
  } = useSuspensionKardex();

  const documentPreview = useSuspensionDocumentPreview();
  const { openPreview } = documentPreview;

  const columns = useMemo(() => createSuspensionKardexColumns(), []);

  const handleBack = useCallback(() => {
    navigate('/suspension-process/list');
  }, [navigate]);

  const handlePreviewEntryDocument = useCallback(
    (entry: SuspensionHistoryEntryResponseDto) => {
      const request = buildKardexEntryPreviewRequest(entry);
      if (!request) return;
      void openPreview(request);
    },
    [openPreview]
  );

  return (
    <PageLayout
      className="sp-kardex-layout"
      header={
        <SuspensionKardexHeader
          total={total}
          isLoading={isLoading}
          onBack={handleBack}
          onRefresh={refresh}
        />
      }
      filters={
        <SuspensionKardexFiltersBar
          filters={draftFilters}
          hasCustomFilters={hasCustomFilters}
          isLoading={isLoading}
          onConnectionChange={setConnectionFilterDraft}
          onClientChange={setClientFilterDraft}
          onTypeChange={setTypeFilter}
          onSubmit={applyFilters}
          onReset={resetFilters}
        />
      }
    >
      <div className="sp-kardex-body">
        {error && (
          <div className="sp-alert sp-alert--danger" role="alert">
            <div className="sp-alert__content">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          </div>
        )}

        <div className="sp-kardex-board">
          {!isLoading && entries.length > 0 && (
            <div className="sp-kardex-head" role="row">
              <button
                type="button"
                className={`sp-kardex-head__btn ${sortConfig?.key === 'connectionId' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('connectionId')}
              >
                <span>Acometida</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`sp-kardex-head__btn ${sortConfig?.key === 'clientName' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('clientName')}
              >
                <span>Titular</span>
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                className={`sp-kardex-head__btn ${sortConfig?.key === 'suspensionType' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('suspensionType')}
              >
                <span>Modalidad / Transición</span>
                <ArrowUpDown size={11} />
              </button>
              <span>Motivo / Observaciones</span>
              <button
                type="button"
                className={`sp-kardex-head__btn ${sortConfig?.key === 'effectiveDate' ? 'is-sorted' : ''}`}
                onClick={() => toggleSort('effectiveDate')}
              >
                <span>Fecha / Origen</span>
                <ArrowUpDown size={11} />
              </button>
              <span className="sp-kardex-head__action">Respaldo</span>
            </div>
          )}

          <DataList<SuspensionHistoryEntryResponseDto>
            data={isLoading ? [] : entries}
            columns={columns}
            isLoading={isLoading}
            loadingState={<CircularProgress />}
            emptyState={
              <EmptyState
                variant="info"
                message="No existen suspensiones registradas en el Kardex para este criterio."
                description="Realice una búsqueda por acometida o cliente para visualizar el Kardex de suspensiones."
              />
            }
            gridClassName="sp-kardex-rows"
            containerClassName="sp-kardex-datalist"
            fullHeight={true}
            pagination={true}
            serverSidePagination={true}
            totalRecords={total}
            currentPage={page}
            pageSize={pageSize}
            onPageChange={setPage}
            showRowsPerPage={false}
            showColumnModal={true}
            showFilters={true}
            showTotalRecords={true}
            sortConfig={sortConfig}
            onSort={(key, direction) => setSort(String(key), direction)}
            renderItem={(entry) => (
              <SuspensionKardexRow
                key={entry.historyId}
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
