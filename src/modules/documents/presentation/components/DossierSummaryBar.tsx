import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileStack,
  FolderCheck
} from 'lucide-react';
import type { DossierStatusSummary } from '../../domain/models/CategorizedDocumentDossier';
import type { DossierStatusFilterBucket } from '../../domain/policies/DossierFilterPolicy';

interface DossierSummaryBarProps {
  readonly summary: DossierStatusSummary;
  readonly activeBucket: DossierStatusFilterBucket;
  readonly onSelectBucket: (bucket: DossierStatusFilterBucket) => void;
}

/**
 * DossierSummaryBar — Presentation Component (SRP)
 *
 * Displays interactive executive KPIs and completion progress bar for the
 * categorized document center. Clicking a metric filters the dossier list.
 * Zero `any`.
 */
export const DossierSummaryBar: React.FC<DossierSummaryBarProps> = ({
  summary,
  activeBucket,
  onSelectBucket
}) => {
  const attentionCount = summary.observed + summary.rejected;
  const pendingOrMissingCount = summary.pending + summary.missing;

  const toggleBucket = (bucket: DossierStatusFilterBucket) => {
    onSelectBucket(activeBucket === bucket ? 'ALL' : bucket);
  };

  return (
    <div className="dossier-summary">
      <div className="dossier-summary__cards">
        <button
          type="button"
          className={`dossier-kpi-card${activeBucket === 'ALL' ? ' dossier-kpi-card--active' : ''}`}
          onClick={() => onSelectBucket('ALL')}
        >
          <span className="dossier-kpi-card__icon dossier-kpi-card__icon--slate">
            <FileStack size={17} />
          </span>
          <div className="dossier-kpi-card__meta">
            <span className="dossier-kpi-card__value">{summary.total}</span>
            <span className="dossier-kpi-card__label">Total Documentos</span>
          </div>
        </button>

        <button
          type="button"
          className={`dossier-kpi-card${activeBucket === 'APPROVED' ? ' dossier-kpi-card--active' : ''}`}
          onClick={() => toggleBucket('APPROVED')}
        >
          <span className="dossier-kpi-card__icon dossier-kpi-card__icon--green">
            <CheckCircle2 size={17} />
          </span>
          <div className="dossier-kpi-card__meta">
            <span className="dossier-kpi-card__value">{summary.approved}</span>
            <span className="dossier-kpi-card__label">
              Aprobados / Completos
            </span>
          </div>
        </button>

        <button
          type="button"
          className={`dossier-kpi-card${activeBucket === 'IN_REVIEW' ? ' dossier-kpi-card--active' : ''}`}
          onClick={() => toggleBucket('IN_REVIEW')}
        >
          <span className="dossier-kpi-card__icon dossier-kpi-card__icon--blue">
            <Clock size={17} />
          </span>
          <div className="dossier-kpi-card__meta">
            <span className="dossier-kpi-card__value">{summary.inReview}</span>
            <span className="dossier-kpi-card__label">
              En Revisión / Parcial
            </span>
          </div>
        </button>

        <button
          type="button"
          className={`dossier-kpi-card${activeBucket === 'ATTENTION' ? ' dossier-kpi-card--active' : ''}`}
          onClick={() => toggleBucket('ATTENTION')}
        >
          <span className="dossier-kpi-card__icon dossier-kpi-card__icon--red">
            <AlertTriangle size={17} />
          </span>
          <div className="dossier-kpi-card__meta">
            <span className="dossier-kpi-card__value">{attentionCount}</span>
            <span className="dossier-kpi-card__label">
              Observados / Rechazados
            </span>
          </div>
        </button>

        <button
          type="button"
          className={`dossier-kpi-card${activeBucket === 'MISSING' ? ' dossier-kpi-card--active' : ''}`}
          onClick={() => toggleBucket('MISSING')}
        >
          <span className="dossier-kpi-card__icon dossier-kpi-card__icon--amber">
            <FolderCheck size={17} />
          </span>
          <div className="dossier-kpi-card__meta">
            <span className="dossier-kpi-card__value">
              {pendingOrMissingCount}
            </span>
            <span className="dossier-kpi-card__label">
              Pendientes / Por Subir
            </span>
          </div>
        </button>
      </div>

      <div className="dossier-progress">
        <div className="dossier-progress__header">
          <span>
            Avance documental consolidado ({summary.available} de{' '}
            {summary.total} con archivo digital disponible)
          </span>
          <strong>{summary.completionPercentage}%</strong>
        </div>
        <div className="dossier-progress__track">
          <div
            className="dossier-progress__fill"
            style={{ width: `${summary.completionPercentage}%` }}
          />
        </div>
      </div>
    </div>
  );
};
