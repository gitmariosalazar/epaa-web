import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  FolderOpen,
  RotateCcw,
  Search,
  X
} from 'lucide-react';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal/DocumentPreviewModal';
import { useCategorizedDossierViewModel } from '../hooks/useCategorizedDossierViewModel';
import { DossierSummaryBar } from '../components/DossierSummaryBar';
import { DossierCategorySection } from '../components/DossierCategorySection';
import '../styles/SolicitudDocumentsDossierPage.css';

/**
 * SolicitudDocumentsDossierPage — Dedicated Categorized Document Center
 *
 * Route: `/solicitudes/:id/documentos`
 * Thin declarative View (MVVM + SRP + DIP). All state, filtering, preview,
 * and download orchestration live in `useCategorizedDossierViewModel`.
 * Zero `any`.
 */
export const SolicitudDocumentsDossierPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { state, setters, handlers } = useCategorizedDossierViewModel(id);

  const hasActiveFilters =
    state.selectedCategory !== 'ALL' ||
    state.selectedStatusBucket !== 'ALL' ||
    state.searchQuery.trim().length > 0;

  if (state.isLoading) {
    return (
      <PageLayout>
        <div className="dossier-page__state">
          <CircularProgress />
          <p>Cargando expediente documental categorizado...</p>
        </div>
      </PageLayout>
    );
  }

  if (state.error || !state.dossier) {
    return (
      <PageLayout>
        <div className="dossier-page__state dossier-page__state--error">
          <AlertTriangle size={34} />
          <h3>No se pudo cargar el Centro Documental</h3>
          <p>{state.error || 'Expediente no encontrado.'}</p>
          <div className="dossier-page__state-actions">
            <Button
              variant="outline"
              size="xs"
              leftIcon={<ArrowLeft size={14} />}
              onClick={() => navigate(`/solicitudes/${id}`)}
            >
              Volver al Expediente
            </Button>
            <Button
              variant="primary"
              size="xs"
              leftIcon={<RotateCcw size={14} />}
              onClick={() => {
                void handlers.refresh();
              }}
            >
              Reintentar
            </Button>
          </div>
        </div>
      </PageLayout>
    );
  }

  const { dossier } = state;

  return (
    <>
      <PageLayout
        header={
          <div className="dossier-header">
            <div className="dossier-header__left">
              <Button
                variant="dashed"
                size="xs"
                leftIcon={<ArrowLeft size={15} />}
                onClick={() => navigate(`/solicitudes/${dossier.solicitudId}`)}
              >
                Volver al Expediente
              </Button>
              <div className="dossier-header__titles">
                <h2>
                  <FolderOpen size={18} />
                  Centro Documental · {dossier.numeroSolicitud}
                </h2>
                <span>
                  Cliente: {dossier.clienteId} · Tipo: {dossier.tipoAcometida}
                </span>
              </div>
            </div>

            <div className="dossier-header__right">
              <ColorChip
                label={dossier.estadoSolicitud}
                color="#6366f1"
                variant="soft"
                size="sm"
              />
              <Button
                variant="dashed"
                size="xs"
                color="indigo"
                leftIcon={<RotateCcw size={14} />}
                isLoading={state.isRefreshing}
                onClick={() => {
                  void handlers.refresh();
                }}
              >
                Actualizar
              </Button>
            </div>
          </div>
        }
      >
        <div className="dossier-page">
          <DossierSummaryBar
            summary={dossier.summary}
            activeBucket={state.selectedStatusBucket}
            onSelectBucket={setters.setSelectedStatusBucket}
          />

          {/* ── Barra de filtros por categoría y búsqueda ── */}
          <div className="dossier-toolbar">
            <div className="dossier-toolbar__tabs">
              <button
                type="button"
                className={`dossier-tab${state.selectedCategory === 'ALL' ? ' dossier-tab--active' : ''}`}
                onClick={() => setters.setSelectedCategory('ALL')}
              >
                Todas ({dossier.summary.total})
              </button>
              {dossier.categories.map((cat) => (
                <button
                  key={cat.code}
                  type="button"
                  className={`dossier-tab${state.selectedCategory === cat.code ? ' dossier-tab--active' : ''}`}
                  onClick={() => setters.setSelectedCategory(cat.code)}
                >
                  {cat.title} ({cat.documents.length})
                </button>
              ))}
            </div>

            <div className="dossier-toolbar__search-row">
              <div className="dossier-search">
                <Search size={15} className="dossier-search__icon" />
                <input
                  type="text"
                  className="dossier-search__input"
                  placeholder="Buscar por nombre, código, fase, estado u observación..."
                  value={state.searchQuery}
                  onChange={(e) => setters.setSearchQuery(e.target.value)}
                />
                {state.searchQuery && (
                  <button
                    type="button"
                    className="dossier-search__clear"
                    onClick={() => setters.setSearchQuery('')}
                    aria-label="Limpiar búsqueda"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handlers.handleClearFilters}
                >
                  Limpiar filtros ({state.visibleDocumentsCount} visibles)
                </Button>
              )}
            </div>
          </div>

          {/* ── Secciones categorizadas ── */}
          {state.filteredCategories.length === 0 ? (
            <div className="dossier-page__empty-filter">
              <FolderOpen size={28} style={{ opacity: 0.45 }} />
              <p>No se encontraron documentos que coincidan con los filtros.</p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handlers.handleClearFilters}
              >
                Ver todos los documentos
              </Button>
            </div>
          ) : (
            <div className="dossier-categories-stack">
              {state.filteredCategories.map((category) => (
                <DossierCategorySection
                  key={category.code}
                  category={category}
                  downloadingDocId={state.downloadingDocId}
                  onPreview={handlers.handleOpenPreview}
                  onDownload={(doc) => {
                    void handlers.handleDownloadDocument(doc);
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </PageLayout>

      {state.activePreviewDoc && (
        <DocumentPreviewModal
          isOpen={Boolean(state.activePreviewDoc)}
          onClose={handlers.handleClosePreview}
          documentUrl={state.previewBlobUrl}
          mimeType={state.previewMimeType ?? state.activePreviewDoc.mimeType}
          isLoading={state.previewLoading}
          loadingMessage="Cargando vista previa segura del documento..."
          errorMessage={state.previewError}
          title={state.activePreviewDoc.title}
          description={`${state.activePreviewDoc.phaseLabel} · ${state.activePreviewDoc.statusLabel}`}
          fileName={
            state.activePreviewDoc.fileName ||
            `${state.activePreviewDoc.documentCode}.pdf`
          }
          onOpenExternal={
            state.previewBlobUrl
              ? () =>
                  window.open(
                    state.previewBlobUrl ?? '',
                    '_blank',
                    'noopener,noreferrer'
                  )
              : undefined
          }
        />
      )}
    </>
  );
};
