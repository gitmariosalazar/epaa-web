import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calculator,
  Camera,
  Clock,
  Coins,
  Droplets,
  ExternalLink,
  Gauge,
  Hash,
  History,
  IdCard,
  Info,
  Layers,
  MapPin,
  MessageSquareText,
  Pencil,
  Percent,
  Receipt,
  Tag,
  User,
  UserCheck
} from 'lucide-react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { Tabs, type TabItem } from '@/shared/presentation/components/Tabs/Tabs';
import { CopyableField } from '@/shared/presentation/components/CopyableField/CopyableField';
import { EmptyState } from '@/shared/presentation/components/common/EmptyState';
import {
  CreatedAtCell,
  RelativeTimeCell
} from '@/shared/presentation/components/Timeline';
import { EvidenceFiles } from '@/shared/files/presentation/components/EvidenceFiles/EvidenceFile';
import { getNoveltyColor } from '@/shared/presentation/utils/colors/novelties.colors';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import { NumberFormatter } from '@/shared/utils/formatters/NumberFormatter';
import type {
  ConnectionReadingDetail,
  ReadingConceptDetail
} from '../../../domain/models/ConnectionReadingDetailHistory';
import {
  buildGoogleMapsUrl,
  formatMonthTitle
} from '../../config/connectionReadingDetailHistoryConfig';

export type ConnectionReadingDetailTab =
  | 'overview'
  | 'concepts'
  | 'photos'
  | 'observations'
  | 'audit';

export interface ConnectionReadingDetailModalProps {
  record: ConnectionReadingDetail | null;
  initialTab?: ConnectionReadingDetailTab;
  onClose: () => void;
  onEdit?: (record: ConnectionReadingDetail) => void;
}

const isDiscountConcept = (concept: ReadingConceptDetail): boolean => {
  const typeUpper = concept.calculationType.trim().toUpperCase();
  const codeUpper = concept.code.trim().toUpperCase();
  return (
    concept.amount < 0 ||
    typeUpper === 'DESCUENTO' ||
    typeUpper === 'DESCUENTO_PORCENTAJE' ||
    codeUpper.startsWith('DESC') ||
    codeUpper.startsWith('SUBSIDIO')
  );
};

const formatPercentageRatio = (ratio: number | null): string | null => {
  if (ratio === null || !Number.isFinite(ratio) || ratio === 0) return null;
  const pct = Math.abs(ratio) <= 1 ? ratio * 100 : ratio;
  const clean = Number.isInteger(pct)
    ? String(pct)
    : Number(pct.toFixed(2)).toString();
  return `${clean}%`;
};

const formatCalculationType = (rawType: string): string | null => {
  const normalized = rawType.trim().toUpperCase();
  if (!normalized) return null;
  const labels: Record<string, string> = {
    TARIFA: 'Tarifa',
    PORCENTAJE: 'Porcentaje',
    FIJO: 'Valor fijo',
    DESCUENTO: 'Descuento',
    DESCUENTO_PORCENTAJE: 'Descuento %',
    VARIABLE: 'Variable',
    CONSUMO: 'Por consumo'
  };
  return (
    labels[normalized] ??
    normalized.charAt(0) + normalized.slice(1).toLowerCase().replace(/_/g, ' ')
  );
};

/**
 * ConnectionReadingDetailModal
 *
 * Full-depth inspection modal for one `ConnectionReadingDetail` record:
 *  - Overview (metrics, connection identity, coordinates with Google Maps link)
 *  - Authenticated Photo Gallery (reuses shared `EvidenceFiles`)
 *  - Detailed Observations list
 *  - Creator & Updaters Audit Trail (reuses `CreatedAtCell` + `RelativeTimeCell`)
 */
export const ConnectionReadingDetailModal: React.FC<
  ConnectionReadingDetailModalProps
> = ({ record, initialTab = 'overview', onClose, onEdit }) => {
  const [activeTab, setActiveTab] =
    useState<ConnectionReadingDetailTab>(initialTab);

  const sortedConcepts = useMemo<ReadingConceptDetail[]>(() => {
    const items = record?.conceptDetails;
    if (!Array.isArray(items) || items.length === 0) return [];
    return [...items].sort((a, b) => {
      const orderDiff = (a.order ?? 0) - (b.order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      return (a.conceptId ?? 0) - (b.conceptId ?? 0);
    });
  }, [record]);

  const conceptSummary = useMemo(() => {
    let companyTotal = 0;
    let externalTotal = 0;
    let discountsTotal = 0;
    let netTotal = 0;
    let hasDiscounts = false;
    let tariffVersion = '';

    for (const concept of sortedConcepts) {
      const amount = Number(concept.amount || 0);
      netTotal += amount;
      if (!tariffVersion && concept.tariffVersion?.trim()) {
        tariffVersion = concept.tariffVersion.trim();
      }
      if (isDiscountConcept(concept)) {
        hasDiscounts = true;
        discountsTotal += amount;
      } else if (concept.isCompanyService) {
        companyTotal += amount;
      } else {
        externalTotal += amount;
      }
    }

    return {
      companyTotal,
      externalTotal,
      discountsTotal,
      netTotal,
      hasDiscounts,
      hasExternal: externalTotal !== 0,
      tariffVersion
    };
  }, [sortedConcepts]);

  const tabs = useMemo<TabItem<ConnectionReadingDetailTab>[]>(() => {
    if (!record) return [];
    return [
      { id: 'overview', label: 'Resumen', icon: <Info size={14} /> },
      {
        id: 'photos',
        label: `Fotografías (${record.photos.length})`,
        icon: <Camera size={14} />
      },
      {
        id: 'observations',
        label: `Observaciones (${record.observations.length})`,
        icon: <MessageSquareText size={14} />
      },
      {
        id: 'audit',
        label: `Auditoría (${record.updatedBy.length})`,
        icon: <History size={14} />
      }
    ];
  }, [record, sortedConcepts.length]);

  if (!record) return null;

  const periodTitle = formatMonthTitle(
    record.readingMonthName,
    record.readingYear
  );
  const noveltyLabel = record.observation?.trim() || 'NORMAL';
  const noveltyColor = getNoveltyColor(noveltyLabel);

  return (
    <Modal
      isOpen={Boolean(record)}
      onClose={() => {
        setActiveTab('overview');
        onClose();
      }}
      title={`Lectura · ${periodTitle}`}
      description={`Acometida ${record.connectionId}${record.readingCode ? ` · ${record.readingCode}` : ''}`}
      icon={<Droplets size={18} />}
      headerColor="teal"
      size="xl"
      footer={
        <div className="crdh-modal__footer">
          {onEdit && (
            <Button
              type="button"
              variant="outline"
              color="amber"
              size="xs"
              leftIcon={<Pencil size={13} />}
              onClick={() => {
                setActiveTab('overview');
                onClose();
                onEdit(record);
              }}
            >
              Editar lectura
            </Button>
          )}
          {record.locationReading && (
            <Button
              type="button"
              variant="outline"
              color="sky"
              size="xs"
              leftIcon={<MapPin size={13} />}
              rightIcon={<ExternalLink size={12} />}
              onClick={() =>
                window.open(
                  buildGoogleMapsUrl(
                    record.locationReading!.lat,
                    record.locationReading!.lng
                  ),
                  '_blank',
                  'noopener,noreferrer'
                )
              }
            >
              Ver en Google Maps
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="xs"
            onClick={() => {
              setActiveTab('overview');
              onClose();
            }}
          >
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="crdh-modal">
        <Tabs<ConnectionReadingDetailTab>
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          className="crdh-modal__tabs"
        />

        {/* ── TAB 1: Overview ── */}
        {activeTab === 'overview' && (
          <div className="crdh-modal__section">
            <div className="crdh-modal__metrics">
              <div className="crdh-metric-card">
                <span className="crdh-metric-card__label">
                  <Gauge size={12} /> Lectura anterior
                </span>
                <strong className="crdh-metric-card__value">
                  {NumberFormatter.format(record.previousReading)} m³
                </strong>
              </div>

              <div className="crdh-metric-card">
                <span className="crdh-metric-card__label">
                  <Gauge size={12} /> Lectura actual
                </span>
                <strong className="crdh-metric-card__value">
                  {NumberFormatter.format(record.currentReading)} m³
                </strong>
              </div>

              <div className="crdh-metric-card crdh-metric-card--accent">
                <span className="crdh-metric-card__label">
                  <Droplets size={12} /> Consumo del mes
                </span>
                <strong className="crdh-metric-card__value">
                  {NumberFormatter.format(record.consumption)} m³
                </strong>
              </div>

              <div className="crdh-metric-card crdh-metric-card--money">
                <span className="crdh-metric-card__label">
                  <Coins size={12} /> Valor facturado
                </span>
                <strong className="crdh-metric-card__value">
                  {CurrencyFormatter.format(record.readingValue)}
                </strong>
              </div>
            </div>

            <div className="crdh-modal__info-grid">
              <div className="crdh-info-panel">
                <h4 className="crdh-info-panel__title">
                  Datos de la acometida y cliente
                </h4>
                <div className="crdh-info-list">
                  <div className="crdh-info-row">
                    <span className="crdh-info-row__label">
                      <User size={12} /> Cliente
                    </span>
                    <span className="crdh-info-row__val">
                      {record.clientName || 'Sin registro'}
                    </span>
                  </div>
                  <div className="crdh-info-row">
                    <span className="crdh-info-row__label">
                      <IdCard size={12} /> Cédula / RUC
                    </span>
                    <span className="crdh-info-row__val">
                      {record.cardId || '—'}
                    </span>
                  </div>
                  <div className="crdh-info-row">
                    <span className="crdh-info-row__label">
                      <Gauge size={12} /> Medidor
                    </span>
                    <span className="crdh-info-row__val">
                      {record.meterNumber || '—'}
                    </span>
                  </div>
                  <div className="crdh-info-row">
                    <span className="crdh-info-row__label">
                      <MapPin size={12} /> Dirección
                    </span>
                    <span className="crdh-info-row__val">
                      {record.address || 'Sin dirección registrada'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="crdh-info-panel">
                <h4 className="crdh-info-panel__title">
                  Captura, estado y trazabilidad
                </h4>
                <div className="crdh-info-list">
                  <div className="crdh-info-row">
                    <span className="crdh-info-row__label">Novedad</span>
                    <ColorChip
                      label={noveltyLabel}
                      color={noveltyColor}
                      variant="soft"
                      size="xs"
                      withDot
                    />
                  </div>
                  <div className="crdh-info-row">
                    <span className="crdh-info-row__label">
                      <Clock size={12} /> Fecha y hora
                    </span>
                    <CreatedAtCell
                      date={record.readingDate}
                      createdBy={record.createdBy?.fullName}
                      prefixLabel="Lectura registrada"
                      size="xs"
                    />
                  </div>
                  {record.readingTime && (
                    <div className="crdh-info-row">
                      <span className="crdh-info-row__label">Hora exacta</span>
                      <span className="crdh-info-row__val crdh-tabular">
                        {record.readingTime}
                      </span>
                    </div>
                  )}
                  <div className="crdh-info-row">
                    <span className="crdh-info-row__label">
                      <MapPin size={12} /> Coordenadas GPS
                    </span>
                    <span className="crdh-info-row__val crdh-tabular">
                      {record.locationReading
                        ? `${record.locationReading.lat.toFixed(6)}, ${record.locationReading.lng.toFixed(6)}`
                        : 'Sin geolocalización'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="crdh-modal__copyables">
              <CopyableField
                value={record.connectionId}
                label="Clave catastral"
                labelIcon={<Hash size={12} />}
              />
              {record.readingCode && (
                <CopyableField
                  value={record.readingCode}
                  label="Código de lectura"
                  labelIcon={<Hash size={12} />}
                />
              )}
              {record.locationReading && (
                <CopyableField
                  value={`${record.locationReading.lat}, ${record.locationReading.lng}`}
                  label="Coordenadas (lat, lng)"
                  labelIcon={<MapPin size={12} />}
                />
              )}
            </div>
          </div>
        )}

        {/* ── TAB 2: Concept Details / Billing Breakdown ── */}
        {activeTab === 'concepts' && (
          <div className="crdh-modal__section">
            {sortedConcepts.length === 0 ? (
              <EmptyState
                icon={Receipt}
                minHeight="210px"
                message="Sin desglose de conceptos"
                description="Esta lectura no registra detalle de rubros o conceptos de facturación asociados."
              />
            ) : (
              <>
                <div className="crdh-concepts-summary">
                  <div className="crdh-concept-kpi crdh-concept-kpi--company">
                    <span className="crdh-concept-kpi__label">
                      <Building2 size={12} /> Servicios EPAA
                    </span>
                    <strong className="crdh-concept-kpi__value">
                      {CurrencyFormatter.format(conceptSummary.companyTotal)}
                    </strong>
                  </div>

                  {conceptSummary.hasExternal && (
                    <div className="crdh-concept-kpi crdh-concept-kpi--external">
                      <span className="crdh-concept-kpi__label">
                        <Layers size={12} /> Otros rubros
                      </span>
                      <strong className="crdh-concept-kpi__value">
                        {CurrencyFormatter.format(conceptSummary.externalTotal)}
                      </strong>
                    </div>
                  )}

                  {conceptSummary.hasDiscounts && (
                    <div className="crdh-concept-kpi crdh-concept-kpi--discount">
                      <span className="crdh-concept-kpi__label">
                        <Tag size={12} /> Descuentos / Subsidios
                      </span>
                      <strong className="crdh-concept-kpi__value crdh-concept-kpi__value--discount">
                        -
                        {CurrencyFormatter.format(
                          Math.abs(conceptSummary.discountsTotal)
                        )}
                      </strong>
                    </div>
                  )}

                  <div className="crdh-concept-kpi crdh-concept-kpi--total">
                    <span className="crdh-concept-kpi__label">
                      <Coins size={12} /> Total desglose
                    </span>
                    <strong className="crdh-concept-kpi__value">
                      {CurrencyFormatter.format(conceptSummary.netTotal)}
                    </strong>
                  </div>
                </div>

                <div className="crdh-concepts-sheet">
                  <div className="crdh-concepts-sheet__head">
                    <div className="crdh-concepts-sheet__title">
                      <Receipt size={14} />
                      <span>Detalle de rubros facturados</span>
                    </div>
                    <div className="crdh-concepts-sheet__badges">
                      {conceptSummary.tariffVersion && (
                        <ColorChip
                          label={`Pliego ${conceptSummary.tariffVersion}`}
                          color="var(--palette-sky)"
                          variant="soft"
                          size="xs"
                        />
                      )}
                      <ColorChip
                        label={`${sortedConcepts.length} ${sortedConcepts.length === 1 ? 'concepto' : 'conceptos'}`}
                        color="var(--palette-teal)"
                        variant="soft"
                        size="xs"
                      />
                    </div>
                  </div>

                  <div className="crdh-concepts-list">
                    {sortedConcepts.map((concept, index) => {
                      const discount = isDiscountConcept(concept);
                      const pctLabel = formatPercentageRatio(
                        concept.percentageApplied
                      );
                      const calcTypeLabel = formatCalculationType(
                        concept.calculationType
                      );
                      const isWater =
                        !discount &&
                        (concept.code.toUpperCase().includes('AGUA') ||
                          concept.name.toUpperCase().includes('AGUA'));
                      const cleanDescription =
                        concept.description?.trim() ?? '';
                      const showDescription =
                        cleanDescription.length > 0 &&
                        cleanDescription.toLowerCase() !==
                          concept.name.trim().toLowerCase();
                      const cleanFormula = concept.formula?.trim() ?? '';
                      const showBase =
                        Number.isFinite(concept.calculationBase) &&
                        concept.calculationBase > 0;

                      const variantClass = discount
                        ? 'crdh-concept-item--discount'
                        : concept.isCompanyService
                          ? 'crdh-concept-item--company'
                          : 'crdh-concept-item--external';

                      return (
                        <div
                          key={`${concept.conceptId}-${concept.code}-${index}`}
                          className={`crdh-concept-item ${variantClass}`}
                        >
                          <div
                            className="crdh-concept-item__icon"
                            aria-hidden="true"
                          >
                            {discount ? (
                              <Tag size={14} />
                            ) : isWater ? (
                              <Droplets size={14} />
                            ) : concept.isCompanyService ? (
                              <Building2 size={14} />
                            ) : (
                              <Layers size={14} />
                            )}
                          </div>

                          <div className="crdh-concept-item__body">
                            <div className="crdh-concept-item__header">
                              <strong className="crdh-concept-item__name">
                                {concept.name}
                              </strong>
                              {concept.code && (
                                <span className="crdh-concept-item__code">
                                  {concept.code}
                                </span>
                              )}
                              <ColorChip
                                label={
                                  discount
                                    ? 'Descuento'
                                    : concept.isCompanyService
                                      ? 'EPAA'
                                      : 'Externo'
                                }
                                color={
                                  discount
                                    ? 'var(--palette-emerald)'
                                    : concept.isCompanyService
                                      ? 'var(--palette-teal)'
                                      : 'var(--palette-indigo)'
                                }
                                variant="soft"
                                size="xs"
                              />
                              {pctLabel && (
                                <ColorChip
                                  label={discount ? `-${pctLabel}` : pctLabel}
                                  color={
                                    discount
                                      ? 'var(--palette-emerald)'
                                      : 'var(--palette-sky)'
                                  }
                                  variant="soft"
                                  size="xs"
                                  icon={<Percent size={10} />}
                                />
                              )}
                            </div>

                            {showDescription && (
                              <p className="crdh-concept-item__desc">
                                {cleanDescription}
                              </p>
                            )}

                            {(showBase || cleanFormula) && (
                              <div className="crdh-concept-item__meta">
                                {showBase && (
                                  <span className="crdh-concept-meta-pill crdh-tabular">
                                    Base:{' '}
                                    {CurrencyFormatter.format(
                                      concept.calculationBase
                                    )}
                                  </span>
                                )}
                                {cleanFormula && (
                                  <span className="crdh-concept-meta-pill crdh-concept-meta-pill--formula">
                                    <Calculator size={11} />
                                    <span>{cleanFormula}</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="crdh-concept-item__amount-col">
                            <span
                              className={`crdh-concept-item__amount crdh-tabular ${
                                discount
                                  ? 'crdh-concept-item__amount--discount'
                                  : ''
                              }`}
                            >
                              {discount
                                ? `-${CurrencyFormatter.format(Math.abs(concept.amount))}`
                                : CurrencyFormatter.format(concept.amount)}
                            </span>
                            {(discount || calcTypeLabel) && (
                              <span className="crdh-concept-item__type">
                                {discount
                                  ? 'Beneficio aplicado'
                                  : calcTypeLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="crdh-concepts-sheet__footer">
                    <div className="crdh-concepts-sheet__footer-left">
                      <span className="crdh-concepts-sheet__total-label">
                        Total facturado del periodo
                      </span>
                      <span className="crdh-concepts-sheet__total-sub">
                        {periodTitle} · {sortedConcepts.length}{' '}
                        {sortedConcepts.length === 1
                          ? 'rubro aplicado'
                          : 'rubros aplicados'}
                      </span>
                    </div>
                    <div className="crdh-concepts-sheet__footer-right">
                      <strong className="crdh-concepts-sheet__total-value crdh-tabular">
                        {CurrencyFormatter.format(conceptSummary.netTotal)}
                      </strong>
                      {Math.abs(conceptSummary.netTotal - record.readingValue) >
                        0.01 && (
                        <span className="crdh-concepts-sheet__total-note crdh-tabular">
                          Valor lectura:{' '}
                          {CurrencyFormatter.format(record.readingValue)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── TAB 2: Photos ── */}
        {activeTab === 'photos' && (
          <div className="crdh-modal__section">
            {record.photos.length === 0 ? (
              <EmptyState
                icon={Camera}
                minHeight="210px"
                message="Sin fotografías registradas"
                description="Esta lectura no cuenta con evidencias fotográficas asociadas."
              />
            ) : (
              <div className="crdh-photos-grid">
                {record.photos.map((photo) => (
                  <div key={photo.photoId} className="crdh-photo-card">
                    <div className="crdh-photo-card__preview">
                      <EvidenceFiles
                        fileId={photo.photoId}
                        filePath={photo.url}
                        category="readings"
                        type={`Foto #${photo.photoId}`}
                        allowDownload
                      />
                    </div>
                    <div className="crdh-photo-card__meta">
                      <p className="crdh-photo-card__desc">
                        {photo.description ||
                          'Evidencia fotográfica de lectura'}
                      </p>
                      {photo.createdAt && (
                        <CreatedAtCell
                          date={photo.createdAt}
                          prefixLabel="Foto registrada"
                          size="xs"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: Observations ── */}
        {activeTab === 'observations' && (
          <div className="crdh-modal__section">
            {record.observations.length === 0 ? (
              <EmptyState
                icon={MessageSquareText}
                minHeight="210px"
                message="Sin observaciones detalladas"
                description="No se registraron observaciones adicionales para este periodo."
              />
            ) : (
              <div className="crdh-observations-list">
                {record.observations.map((obs) => (
                  <div key={obs.observationId} className="crdh-obs-card">
                    <div className="crdh-obs-card__head">
                      <strong className="crdh-obs-card__title">
                        {obs.title}
                      </strong>
                      {obs.createdAt && (
                        <CreatedAtCell
                          date={obs.createdAt}
                          prefixLabel="Observación registrada"
                          size="xs"
                        />
                      )}
                    </div>
                    {obs.description && (
                      <p className="crdh-obs-card__desc">{obs.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: Audit Trail ── */}
        {activeTab === 'audit' && (
          <div className="crdh-modal__section">
            <div className="crdh-audit-block">
              <h4 className="crdh-info-panel__title">
                <UserCheck size={14} /> Responsable de creación
              </h4>
              {record.createdBy ? (
                <div className="crdh-audit-user-card">
                  <div className="crdh-audit-user-card__info">
                    <strong>{record.createdBy.fullName}</strong>
                    <span>@{record.createdBy.username}</span>
                  </div>
                  <CreatedAtCell
                    date={record.readingDate}
                    prefixLabel="Lectura creada"
                    size="xs"
                  />
                </div>
              ) : (
                <p className="crdh-muted-note">
                  Sin usuario creador registrado.
                </p>
              )}
            </div>

            <div className="crdh-audit-block">
              <h4 className="crdh-info-panel__title">
                <History size={14} /> Historial de actualizaciones (
                {record.updatedBy.length})
              </h4>
              {record.updatedBy.length === 0 ? (
                <EmptyState
                  icon={History}
                  minHeight="160px"
                  message="Sin modificaciones registradas"
                  description="Esta lectura conserva sus valores originales sin ediciones posteriores."
                />
              ) : (
                <div className="crdh-updaters-list">
                  {record.updatedBy.map((updater, idx) => (
                    <div
                      key={`${updater.userId}-${idx}`}
                      className="crdh-audit-user-card"
                    >
                      <div className="crdh-audit-user-card__info">
                        <strong>{updater.fullName}</strong>
                        <span>@{updater.username}</span>
                      </div>
                      <RelativeTimeCell
                        date={updater.updatedAt}
                        prefixLabel="Actualización realizada"
                        size="xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
