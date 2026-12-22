/**
 * PRESENTATION (SRP + DIP) — TechnicalFeasibilitySheetModal
 *
 * Generates the official EPAA-SERV institutional technical feasibility report
 * ("INFORME DE AGUA POTABLE / INFORME DE ALCANTARILLADO" with 4 departmental signature slots)
 * once the field technical inspection report has been submitted.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  Droplets,
  Eye,
  FileCheck2,
  Layers,
  Loader2,
  PenTool,
  X
} from 'lucide-react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal/DocumentPreviewModal';
import type { RequestDetailByClientResponse } from '../../../domain/models/Solicitud';
import type { InspectionReportResponse } from '../../../domain/dto/WorkOrderReportResponse';
import type {
  InstitutionalSignatureDepartmentKey,
  TechnicalFeasibilitySheetPayload
} from '../../../domain/models/TechnicalFeasibilitySheet';
import { mapInspectionToTechnicalFeasibilityPayload } from '../../../domain/mappers/TechnicalFeasibilitySheetMapper';
import { WorkOrderRepositoryImpl } from '../../../infrastructure/repositories/WorkOrderRepositoryImpl';
import { ReactPdfTechnicalFeasibilityAdapter } from '../../../infrastructure/pdf/ReactPdfTechnicalFeasibilityAdapter';
import { GenerateTechnicalFeasibilitySheetPdfUseCase } from '../../../application/usecases/GenerateTechnicalFeasibilitySheetPdfUseCase';
import './TechnicalFeasibilitySheetModal.css';

export interface TechnicalFeasibilitySheetModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly solicitud: RequestDetailByClientResponse;
  readonly initialReport?: InspectionReportResponse | null;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseNullableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function triggerDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const TechnicalFeasibilitySheetModal: React.FC<
  TechnicalFeasibilitySheetModalProps
> = ({ isOpen, onClose, solicitud, initialReport = null }) => {
  const workOrderRepo = useMemo(() => new WorkOrderRepositoryImpl(), []);
  const pdfUseCase = useMemo(
    () =>
      new GenerateTechnicalFeasibilitySheetPdfUseCase(
        new ReactPdfTechnicalFeasibilityAdapter()
      ),
    []
  );

  const [loadingReport, setLoadingReport] = useState(false);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);
  const [payload, setPayload] = useState<TechnicalFeasibilitySheetPayload>(() =>
    mapInspectionToTechnicalFeasibilityPayload(solicitud, initialReport)
  );
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewFileName, setPreviewFileName] = useState(
    `informe-epaa-serv-${solicitud.solicitudNumero || 'solicitud'}.pdf`
  );

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setPdfError(null);
    setLoadWarning(null);

    if (initialReport) {
      setPayload(
        mapInspectionToTechnicalFeasibilityPayload(solicitud, initialReport)
      );
      return;
    }

    const fetchFullInspectionReport = async () => {
      if (!solicitud.solicitudNumero) {
        setPayload(mapInspectionToTechnicalFeasibilityPayload(solicitud, null));
        return;
      }

      setLoadingReport(true);
      try {
        const fetched =
          await workOrderRepo.getWorkOrderInspectionDetailByOrderCodeOrRequestNumber(
            solicitud.solicitudNumero
          );
        if (cancelled) return;
        setPayload(
          mapInspectionToTechnicalFeasibilityPayload(solicitud, fetched)
        );
      } catch {
        if (cancelled) return;
        setPayload(mapInspectionToTechnicalFeasibilityPayload(solicitud, null));
        setLoadWarning(
          'Se precargaron los costos base del expediente. Verifica los campos técnicos antes de generar el PDF.'
        );
      } finally {
        if (!cancelled) {
          setLoadingReport(false);
        }
      }
    };

    void fetchFullInspectionReport();
    return () => {
      cancelled = true;
    };
  }, [isOpen, initialReport, solicitud, workOrderRepo]);

  const updateWater = useCallback(
    (patch: Partial<TechnicalFeasibilitySheetPayload['water']>) => {
      setPayload((prev) => {
        const nextWater = { ...prev.water, ...patch };
        if (
          'constructionBudgetCost' in patch ||
          'supervisionCost' in patch ||
          'supervisionCostChecked' in patch
        ) {
          const base = nextWater.constructionBudgetCost ?? 0;
          const sup = nextWater.supervisionCostChecked
            ? (nextWater.supervisionCost ?? 0)
            : 0;
          nextWater.waterTotalCost =
            nextWater.constructionBudgetCost !== null ||
            (nextWater.supervisionCostChecked &&
              nextWater.supervisionCost !== null)
              ? round2(base + sup)
              : null;
          nextWater.waterTotalChecked =
            nextWater.enabled && nextWater.waterTotalCost !== null;
        }
        return { ...prev, water: nextWater };
      });
    },
    []
  );

  const updateSewer = useCallback(
    (patch: Partial<TechnicalFeasibilitySheetPayload['sewer']>) => {
      setPayload((prev) => {
        const nextSewer = { ...prev.sewer, ...patch };
        if ('constructionBudgetCost' in patch) {
          const base = nextSewer.constructionBudgetCost;
          nextSewer.technicalSupervision2PercentCost =
            base !== null ? round2(base * 0.02) : null;
          nextSewer.technicalSupervision2PercentChecked =
            nextSewer.enabled &&
            nextSewer.technicalSupervision2PercentCost !== null;
        }
        if (
          'constructionBudgetCost' in patch ||
          'technicalSupervision2PercentCost' in patch ||
          'technicalSupervision2PercentChecked' in patch
        ) {
          const base = nextSewer.constructionBudgetCost ?? 0;
          const sup2 = nextSewer.technicalSupervision2PercentChecked
            ? (nextSewer.technicalSupervision2PercentCost ?? 0)
            : 0;
          nextSewer.sewerTotalCost =
            nextSewer.constructionBudgetCost !== null ||
            (nextSewer.technicalSupervision2PercentChecked &&
              nextSewer.technicalSupervision2PercentCost !== null)
              ? round2(base + sup2)
              : null;
          nextSewer.sewerTotalChecked =
            nextSewer.enabled && nextSewer.sewerTotalCost !== null;
        }
        return { ...prev, sewer: nextSewer };
      });
    },
    []
  );

  const updateSignatureName = useCallback(
    (key: InstitutionalSignatureDepartmentKey, signerName: string) => {
      setPayload((prev) => ({
        ...prev,
        signatures: prev.signatures.map((slot) =>
          slot.key === key ? { ...slot, signerName } : slot
        )
      }));
    },
    []
  );

  const handleGenerate = async (mode: 'preview' | 'download') => {
    setIsGeneratingPdf(true);
    setPdfError(null);
    if (mode === 'preview') {
      setPreviewOpen(true);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
    }

    try {
      const file = await pdfUseCase.execute(payload);
      setPreviewFileName(file.name);

      if (mode === 'download') {
        triggerDownload(file);
      } else {
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      }
    } catch (error: unknown) {
      setPdfError(
        error instanceof Error
          ? error.message
          : 'No se pudo generar el PDF oficial EPAA-SERV.'
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Hoja Oficial EPAA-SERV — Informe Técnico (4 Firmas)"
        description={`Solicitud ${solicitud.solicitudNumero} · Documento oficial para firmas departamentales`}
        icon={<FileCheck2 size={20} />}
        size="xl"
        height="95vh"
        maxHeight="95vh"
        headerColor="indigo"
        footer={
          <div className="tech-sheet-modal__footer">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              leftIcon={<X size={15} />}
              disabled={isGeneratingPdf}
              onClick={onClose}
            >
              Cerrar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isGeneratingPdf || loadingReport}
              leftIcon={
                isGeneratingPdf ? (
                  <Loader2 size={15} className="tech-sheet-spin" />
                ) : (
                  <Eye size={15} />
                )
              }
              onClick={() => {
                void handleGenerate('preview');
              }}
            >
              Vista Previa Oficial
            </Button>
            <Button
              type="button"
              variant="primary"
              size="xs"
              disabled={isGeneratingPdf || loadingReport}
              leftIcon={
                isGeneratingPdf ? (
                  <Loader2 size={15} className="tech-sheet-spin" />
                ) : (
                  <Download size={15} />
                )
              }
              onClick={() => {
                void handleGenerate('download');
              }}
            >
              Descargar PDF para Firmas
            </Button>
          </div>
        }
      >
        <div className="tech-sheet-modal__body">
          {loadingReport ? (
            <div className="tech-sheet-modal__loading">
              <Loader2 size={24} className="tech-sheet-spin" />
              <span>Cargando datos técnicos de la inspección...</span>
            </div>
          ) : (
            <>
              {loadWarning && (
                <div className="tech-sheet-alert tech-sheet-alert--warn">
                  <AlertCircle size={16} />
                  <span>{loadWarning}</span>
                </div>
              )}

              {pdfError && (
                <div className="tech-sheet-alert tech-sheet-alert--error">
                  <AlertCircle size={16} />
                  <span>{pdfError}</span>
                </div>
              )}

              {/* Header Metadata */}
              <div className="tech-sheet-card">
                <div className="tech-sheet-grid-3">
                  <label className="tech-sheet-field">
                    <span>N° Secuencial / Solicitud</span>
                    <input
                      type="text"
                      value={payload.formSequentialNumber}
                      onChange={(e) =>
                        setPayload((prev) => ({
                          ...prev,
                          formSequentialNumber: e.target.value
                        }))
                      }
                    />
                  </label>
                  <label className="tech-sheet-field">
                    <span>Solicitante</span>
                    <input type="text" value={payload.applicantName} readOnly />
                  </label>
                  <label className="tech-sheet-field">
                    <span>Dictamen de Inspección</span>
                    <input
                      type="text"
                      value={payload.inspectionResult}
                      readOnly
                    />
                  </label>
                </div>
              </div>

              {/* Section 1: INFORME DE AGUA POTABLE */}
              <div className="tech-sheet-card">
                <div className="tech-sheet-card__header">
                  <div className="tech-sheet-card__title">
                    <Droplets size={16} />
                    <h4>INFORME DE AGUA POTABLE</h4>
                  </div>
                  <label className="tech-sheet-toggle">
                    <input
                      type="checkbox"
                      checked={payload.water.enabled}
                      onChange={(e) =>
                        updateWater({
                          enabled: e.target.checked,
                          constructionBudgetChecked:
                            e.target.checked &&
                            payload.water.constructionBudgetCost !== null,
                          waterTotalChecked:
                            e.target.checked &&
                            payload.water.waterTotalCost !== null
                        })
                      }
                    />
                    <span>Incluir sección en PDF</span>
                  </label>
                </div>

                {payload.water.enabled && (
                  <div className="tech-sheet-section-content">
                    <div className="tech-sheet-grid-3">
                      <label className="tech-sheet-field">
                        <span className="tech-sheet-check-inline">
                          <input
                            type="checkbox"
                            checked={payload.water.constructionBudgetChecked}
                            onChange={(e) =>
                              updateWater({
                                constructionBudgetChecked: e.target.checked
                              })
                            }
                          />
                          Presupuestos de construcción ($)
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={payload.water.constructionBudgetCost ?? ''}
                          onChange={(e) =>
                            updateWater({
                              constructionBudgetCost: parseNullableNumber(
                                e.target.value
                              ),
                              constructionBudgetChecked: e.target.value.trim() !== ''
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span className="tech-sheet-check-inline">
                          <input
                            type="checkbox"
                            checked={payload.water.supervisionCostChecked}
                            onChange={(e) =>
                              updateWater({
                                supervisionCostChecked: e.target.checked
                              })
                            }
                          />
                          Costo supervisión / Fiscalización ($)
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={payload.water.supervisionCost ?? ''}
                          onChange={(e) =>
                            updateWater({
                              supervisionCost: parseNullableNumber(
                                e.target.value
                              ),
                              supervisionCostChecked:
                                Number(e.target.value) > 0
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span className="tech-sheet-check-inline">
                          <input
                            type="checkbox"
                            checked={payload.water.waterTotalChecked}
                            onChange={(e) =>
                              updateWater({
                                waterTotalChecked: e.target.checked
                              })
                            }
                          />
                          COSTO DE AGUA POTABLE ($)
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={payload.water.waterTotalCost ?? ''}
                          onChange={(e) =>
                            updateWater({
                              waterTotalCost: parseNullableNumber(
                                e.target.value
                              )
                            })
                          }
                        />
                      </label>
                    </div>

                    <div className="tech-sheet-grid-4">
                      <label className="tech-sheet-field">
                        <span>(P) Presión Promedio (PSI)</span>
                        <input
                          type="number"
                          step="0.1"
                          value={payload.water.averagePressurePsi ?? ''}
                          onChange={(e) =>
                            updateWater({
                              averagePressurePsi: parseNullableNumber(
                                e.target.value
                              )
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span>(ø) Diámetro Tubería Existente (mm)</span>
                        <input
                          type="text"
                          value={payload.water.existingPipeDiameterMm}
                          onChange={(e) =>
                            updateWater({
                              existingPipeDiameterMm: e.target.value
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span>Red Matriz a (m)</span>
                        <input
                          type="number"
                          step="0.1"
                          value={payload.water.mainNetworkDistanceMeters ?? ''}
                          onChange={(e) =>
                            updateWater({
                              mainNetworkDistanceMeters: parseNullableNumber(
                                e.target.value
                              )
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span>Material Red Matriz</span>
                        <input
                          type="text"
                          value={payload.water.mainNetworkMaterial}
                          onChange={(e) =>
                            updateWater({
                              mainNetworkMaterial: e.target.value
                            })
                          }
                        />
                      </label>
                    </div>

                    <div className="tech-sheet-grid-2">
                      <label className="tech-sheet-field">
                        <span>En la Calle</span>
                        <input
                          type="text"
                          value={payload.water.mainNetworkStreet}
                          onChange={(e) =>
                            updateWater({ mainNetworkStreet: e.target.value })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span>Informes Adicionales</span>
                        <input
                          type="text"
                          value={payload.water.additionalReportsNote}
                          onChange={(e) =>
                            updateWater({
                              additionalReportsNote: e.target.value
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: INFORME DE ALCANTARILLADO */}
              <div className="tech-sheet-card">
                <div className="tech-sheet-card__header">
                  <div className="tech-sheet-card__title">
                    <Layers size={16} />
                    <h4>INFORME DE ALCANTARILLADO</h4>
                  </div>
                  <label className="tech-sheet-toggle">
                    <input
                      type="checkbox"
                      checked={payload.sewer.enabled}
                      onChange={(e) =>
                        updateSewer({
                          enabled: e.target.checked,
                          constructionBudgetChecked:
                            e.target.checked &&
                            payload.sewer.constructionBudgetCost !== null,
                          technicalSupervision2PercentChecked:
                            e.target.checked &&
                            payload.sewer.technicalSupervision2PercentCost !==
                              null,
                          sewerTotalChecked:
                            e.target.checked &&
                            payload.sewer.sewerTotalCost !== null
                        })
                      }
                    />
                    <span>Incluir sección en PDF</span>
                  </label>
                </div>

                {payload.sewer.enabled && (
                  <div className="tech-sheet-section-content">
                    <div className="tech-sheet-grid-3">
                      <label className="tech-sheet-field">
                        <span className="tech-sheet-check-inline">
                          <input
                            type="checkbox"
                            checked={payload.sewer.constructionBudgetChecked}
                            onChange={(e) =>
                              updateSewer({
                                constructionBudgetChecked: e.target.checked
                              })
                            }
                          />
                          Presupuestos de construcción ($)
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={payload.sewer.constructionBudgetCost ?? ''}
                          onChange={(e) =>
                            updateSewer({
                              constructionBudgetCost: parseNullableNumber(
                                e.target.value
                              ),
                              constructionBudgetChecked: e.target.value.trim() !== ''
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span className="tech-sheet-check-inline">
                          <input
                            type="checkbox"
                            checked={
                              payload.sewer.technicalSupervision2PercentChecked
                            }
                            onChange={(e) =>
                              updateSewer({
                                technicalSupervision2PercentChecked:
                                  e.target.checked
                              })
                            }
                          />
                          Dir. Técnica y Fiscalización 2% ($)
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={
                            payload.sewer.technicalSupervision2PercentCost ?? ''
                          }
                          onChange={(e) =>
                            updateSewer({
                              technicalSupervision2PercentCost:
                                parseNullableNumber(e.target.value)
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span className="tech-sheet-check-inline">
                          <input
                            type="checkbox"
                            checked={payload.sewer.sewerTotalChecked}
                            onChange={(e) =>
                              updateSewer({
                                sewerTotalChecked: e.target.checked
                              })
                            }
                          />
                          COSTO ALCANTARILLADO ($)
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={payload.sewer.sewerTotalCost ?? ''}
                          onChange={(e) =>
                            updateSewer({
                              sewerTotalCost: parseNullableNumber(
                                e.target.value
                              )
                            })
                          }
                        />
                      </label>
                    </div>

                    <div className="tech-sheet-grid-4">
                      <label className="tech-sheet-field">
                        <span>(h) Altura de Pozos Existentes (m)</span>
                        <input
                          type="number"
                          step="0.01"
                          value={
                            payload.sewer.existingManholeHeightMeters ?? ''
                          }
                          onChange={(e) =>
                            updateSewer({
                              existingManholeHeightMeters: parseNullableNumber(
                                e.target.value
                              )
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span>(ø) Diámetro Tubería Existente (mm)</span>
                        <input
                          type="text"
                          value={payload.sewer.existingPipeDiameterMm}
                          onChange={(e) =>
                            updateSewer({
                              existingPipeDiameterMm: e.target.value
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span>Red Matriz a (m)</span>
                        <input
                          type="number"
                          step="0.1"
                          value={payload.sewer.mainNetworkDistanceMeters ?? ''}
                          onChange={(e) =>
                            updateSewer({
                              mainNetworkDistanceMeters: parseNullableNumber(
                                e.target.value
                              )
                            })
                          }
                        />
                      </label>

                      <label className="tech-sheet-field">
                        <span>En la Calle</span>
                        <input
                          type="text"
                          value={payload.sewer.mainNetworkStreet}
                          onChange={(e) =>
                            updateSewer({ mainNetworkStreet: e.target.value })
                          }
                        />
                      </label>
                    </div>

                    <label className="tech-sheet-field">
                      <span>Informes Adicionales (detalle opcional)</span>
                      <input
                        type="text"
                        placeholder="Ej: Anexos de presupuesto y cálculo hidráulico"
                        value={payload.sewer.additionalReportsExtra}
                        onChange={(e) =>
                          updateSewer({
                            additionalReportsExtra: e.target.value
                          })
                        }
                      />
                    </label>
                  </div>
                )}
              </div>

              {/* Section 3: OBSERVACIONES */}
              <div className="tech-sheet-card">
                <label className="tech-sheet-field">
                  <span>OBSERVACIONES (aparecen en el recuadro oficial)</span>
                  <textarea
                    rows={3}
                    value={payload.observations}
                    onChange={(e) =>
                      setPayload((prev) => ({
                        ...prev,
                        observations: e.target.value
                      }))
                    }
                  />
                </label>
              </div>

              {/* Section 4: 4 FIRMAS DEPARTAMENTALES */}
              <div className="tech-sheet-card">
                <div className="tech-sheet-card__header">
                  <div className="tech-sheet-card__title">
                    <PenTool size={16} />
                    <h4>Firmas Departamentales (4 Responsables — opcional indicar nombre)</h4>
                  </div>
                </div>
                <div className="tech-sheet-grid-4">
                  {payload.signatures.map((slot) => (
                    <label key={slot.key} className="tech-sheet-field">
                      <span>
                        <strong>{slot.actionHeader}</strong> ·{' '}
                        {slot.departmentLabel}
                      </span>
                      <input
                        type="text"
                        placeholder="Nombre del firmante (opcional)"
                        value={slot.signerName}
                        onChange={(e) =>
                          updateSignatureName(slot.key, e.target.value)
                        }
                      />
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </Modal>

      <DocumentPreviewModal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        documentUrl={previewUrl}
        title="Vista Previa — Informe Oficial EPAA-SERV (4 Firmas)"
        description={`Solicitud ${solicitud.solicitudNumero} · Listo para firma electrónica (FirmaEC) o impresión`}
        fileName={previewFileName}
        mimeType="application/pdf"
        width="md"
        isLoading={isGeneratingPdf}
        loadingMessage="Generando hoja oficial EPAA-SERV..."
        errorMessage={pdfError}
        onOpenExternal={
          previewUrl
            ? () => {
                window.open(previewUrl, '_blank', 'noopener,noreferrer');
              }
            : undefined
        }
      />
    </>
  );
};
