import React, { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  CreditCard,
  Download,
  Eye,
  FileSignature,
  FileText,
  HardDrive,
  Loader2,
  ShieldCheck,
  Wrench
} from 'lucide-react';
import { Card } from '@/shared/presentation/components/Card/Card';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import type {
  DocumentCategoryCode,
  DossierCategoryGroup,
  DossierDocumentItem
} from '../../domain/models/CategorizedDocumentDossier';
import {
  formatDossierDate,
  formatDossierFileSize,
  getDocumentStatusVisualMeta
} from '../../domain/policies/DossierFilterPolicy';

interface DossierCategorySectionProps {
  readonly category: DossierCategoryGroup;
  readonly downloadingDocId: string | null;
  readonly onPreview: (doc: DossierDocumentItem) => void;
  readonly onDownload: (doc: DossierDocumentItem) => void;
}

const CATEGORY_ICONS: Readonly<Record<DocumentCategoryCode, React.ReactNode>> =
  Object.freeze({
    REQUISITOS_INICIALES: <ClipboardList size={17} />,
    PAGOS_INSPECCION: <CreditCard size={17} />,
    INSPECCION_TECNICA: <ShieldCheck size={17} />,
    CONTRATOS_SERVICIO: <FileSignature size={17} />,
    INSTALACION_CAMPO: <Wrench size={17} />
  });

const CATEGORY_ACCENTS: Readonly<Record<DocumentCategoryCode, string>> =
  Object.freeze({
    REQUISITOS_INICIALES: '#f59e0b',
    PAGOS_INSPECCION: '#10b981',
    INSPECCION_TECNICA: '#6366f1',
    CONTRATOS_SERVICIO: '#ec4899',
    INSTALACION_CAMPO: '#0ea5e9'
  });

/**
 * DossierCategorySection — Presentation Component (SRP)
 *
 * Renders a collapsible category card with its phase badge, counters,
 * and rich document rows (status chip, observation alert, preview & download).
 * Zero `any`.
 */
export const DossierCategorySection: React.FC<DossierCategorySectionProps> = ({
  category,
  downloadingDocId,
  onPreview,
  onDownload
}) => {
  const [expanded, setExpanded] = useState(true);
  const accent = CATEGORY_ACCENTS[category.code];
  const hasAttention =
    category.counts.observed > 0 || category.counts.rejected > 0;

  return (
    <Card className="dossier-category-card">
      <button
        type="button"
        className="dossier-category-card__header"
        onClick={() => setExpanded((prev) => !prev)}
      >
        <div className="dossier-category-card__title-block">
          <span
            className="dossier-category-card__icon"
            style={{ color: accent, background: `${accent}18` }}
          >
            {CATEGORY_ICONS[category.code]}
          </span>
          <div className="dossier-category-card__titles">
            <div className="dossier-category-card__title-row">
              <h3>{category.title}</h3>
              <span className="dossier-category-card__phase">
                {category.phaseRange}
              </span>
            </div>
            <p>{category.description}</p>
          </div>
        </div>

        <div className="dossier-category-card__right">
          <ColorChip
            color={hasAttention ? '#ef4444' : accent}
            label={`${category.documents.length} doc${category.documents.length === 1 ? '' : 's'}`}
            variant="soft"
            size="xs"
          />
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {expanded && (
        <div className="dossier-category-card__body">
          {category.documents.length === 0 ? (
            <div className="dossier-category-card__empty">
              <FileText size={20} style={{ opacity: 0.45 }} />
              <span>
                Aún no existen documentos registrados en esta etapa del trámite.
              </span>
            </div>
          ) : (
            <div className="dossier-doc-list">
              {category.documents.map((doc) => {
                const statusMeta = getDocumentStatusVisualMeta(doc.status);
                const hasFile = Boolean(doc.fileUrl?.trim());
                const formattedSize = formatDossierFileSize(doc.sizeInBytes);
                const uploadedStr = formatDossierDate(doc.uploadedAt);
                const validatedStr = formatDossierDate(doc.validatedAt);
                const isDownloadingThis = downloadingDocId === doc.id;

                return (
                  <div
                    key={doc.id}
                    className={`dossier-doc-row${
                      doc.status === 'RECHAZADO' || doc.status === 'OBSERVADO'
                        ? ' dossier-doc-row--attention'
                        : ''
                    }`}
                  >
                    <div className="dossier-doc-row__main">
                      <div className="dossier-doc-row__top">
                        <span className="dossier-doc-row__code">
                          {doc.documentCode}
                        </span>
                        <span className="dossier-doc-row__phase">
                          {doc.phaseLabel}
                        </span>
                        <span
                          className="dossier-doc-row__status-badge"
                          style={{
                            color: statusMeta.color,
                            background: statusMeta.bg
                          }}
                        >
                          {doc.statusLabel}
                        </span>
                      </div>

                      <div className="dossier-doc-row__title">{doc.title}</div>

                      {doc.subtitle && (
                        <div className="dossier-doc-row__subtitle">
                          {doc.subtitle}
                        </div>
                      )}

                      <div className="dossier-doc-row__meta">
                        {uploadedStr && (
                          <span>
                            <Calendar size={12} /> Cargado: {uploadedStr}
                          </span>
                        )}
                        {validatedStr && (
                          <span>
                            <ShieldCheck size={12} /> Validado/Firmado:{' '}
                            {validatedStr}
                          </span>
                        )}
                        {formattedSize && (
                          <span>
                            <HardDrive size={12} /> {formattedSize}
                          </span>
                        )}
                      </div>

                      {doc.observation && (
                        <div className="dossier-doc-row__observation">
                          <AlertTriangle size={14} />
                          <span>{doc.observation}</span>
                        </div>
                      )}
                    </div>

                    <div className="dossier-doc-row__actions">
                      {hasFile ? (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            leftIcon={<Eye size={13} />}
                            onClick={() => onPreview(doc)}
                          >
                            Ver
                          </Button>
                          <Button
                            type="button"
                            variant="primary"
                            size="xs"
                            disabled={isDownloadingThis}
                            leftIcon={
                              isDownloadingThis ? (
                                <Loader2 size={13} className="spin-icon" />
                              ) : (
                                <Download size={13} />
                              )
                            }
                            onClick={() => onDownload(doc)}
                          >
                            Descargar
                          </Button>
                        </>
                      ) : (
                        <span className="dossier-doc-row__no-file">
                          Sin archivo cargado
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Card>
  );
};
