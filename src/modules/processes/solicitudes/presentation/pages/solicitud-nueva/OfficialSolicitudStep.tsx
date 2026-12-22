/**
 * PRESENTATION (SRP) — OfficialSolicitudStep (Wizard Step 2)
 *
 * Dual-mode EPAA-SERV ("Solicitud de Servicios Varios") step:
 *  - Mode A (`TEMPLATE`): Official checklist + interactive Croquis (Google Maps / Freehand + street text labels)
 *    + PDF generation with both signature paths (Download→FirmaEC/Physical→Upload OR On-Screen SignaturePad).
 *  - Mode B (`UPLOAD_PDF`): Direct upload of an already-signed PDF + optional map pin for GPS coordinates.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileCheck2,
  FilePenLine,
  FileUp,
  ImagePlus,
  Info,
  Loader2,
  Map as MapIcon,
  Pencil,
  PenTool,
  Trash2,
  UploadCloud
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { DocumentPreviewModal } from '@/shared/presentation/components/DocumentPreviewModal/DocumentPreviewModal';
import type {
  OfficialSolicitudFormDraft,
  SewerServiceOption,
  WaterServiceOption
} from '../../../domain/models/OfficialSolicitudForm';
import {
  SEWER_SERVICE_OPTIONS,
  WATER_SERVICE_OPTIONS,
  validateUploadedOfficialPdfFile
} from '../../../domain/policies/OfficialSolicitudFormPolicy';
import { GenerateOfficialSolicitudPdfUseCase } from '../../../application/usecases/GenerateOfficialSolicitudPdfUseCase';
import { ReactPdfOfficialSolicitudAdapter } from '../../../infrastructure/pdf/ReactPdfOfficialSolicitudAdapter';
import { CanvasCroquisImageNormalizer } from '../../../infrastructure/images/CanvasCroquisImageNormalizer';
import { MapLocationPicker } from '../../components/official-form/MapLocationPicker';
import { CroquisEditor } from '../../components/official-form/CroquisEditor';
import { SignaturePad } from '../../components/official-form/SignaturePad';
import type { SolicitudForm } from './types';
import '../../styles/OfficialSolicitudStep.css';

interface OfficialSolicitudStepProps {
  form: SolicitudForm;
  draft: OfficialSolicitudFormDraft;
  onChange: (nextDraft: OfficialSolicitudFormDraft) => void;
  errors?: Record<string, string>;
}

function triggerFileDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

interface PreviewModalState {
  readonly isOpen: boolean;
  readonly isLoading: boolean;
  readonly url: string | null;
  readonly title: string;
  readonly description: string;
  readonly fileName: string;
  readonly mimeType: string | null;
  readonly errorMessage: string | null;
}

const INITIAL_PREVIEW_STATE: PreviewModalState = {
  isOpen: false,
  isLoading: false,
  url: null,
  title: 'Solicitud de Servicios Varios (EPAA-SERV)',
  description: '',
  fileName: 'solicitud-epaa-serv.pdf',
  mimeType: 'application/pdf',
  errorMessage: null
};

export const OfficialSolicitudStep: React.FC<OfficialSolicitudStepProps> = ({
  form,
  draft,
  onChange,
  errors = {}
}) => {
  const pdfUseCase = useMemo(
    () =>
      new GenerateOfficialSolicitudPdfUseCase(
        new ReactPdfOfficialSolicitudAdapter()
      ),
    []
  );

  const croquisImageNormalizer = useMemo(
    () => new CanvasCroquisImageNormalizer(),
    []
  );

  const fileInputSignedRef = useRef<HTMLInputElement | null>(null);
  const fileInputDirectRef = useRef<HTMLInputElement | null>(null);
  const fileInputCroquisImageRef = useRef<HTMLInputElement | null>(null);

  const [croquisTab, setCroquisTab] = useState<'map' | 'freehand' | 'upload'>(
    draft.croquisOrigin === 'FREEHAND'
      ? 'freehand'
      : draft.croquisOrigin === 'UPLOADED_IMAGE'
        ? 'upload'
        : 'map'
  );
  const [uploadedCroquisImageName, setUploadedCroquisImageName] = useState<
    string | null
  >(null);
  const [isNormalizingCroquisImage, setIsNormalizingCroquisImage] =
    useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<PreviewModalState>(
    INITIAL_PREVIEW_STATE
  );

  // Clean up active Blob URL whenever it changes or component unmounts
  useEffect(() => {
    const activeUrl = previewState.url;
    return () => {
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [previewState.url]);

  const openFileInPreviewModal = useCallback(
    (file: File, description: string) => {
      const objectUrl = URL.createObjectURL(file);
      setPreviewState({
        isOpen: true,
        isLoading: false,
        url: objectUrl,
        title: 'Solicitud de Servicios Varios (EPAA-SERV)',
        description,
        fileName: file.name,
        mimeType: file.type || 'application/pdf',
        errorMessage: null
      });
    },
    []
  );

  const handleClosePreviewModal = useCallback(() => {
    setPreviewState(INITIAL_PREVIEW_STATE);
  }, []);

  const updateDraft = useCallback(
    (
      patch: Partial<OfficialSolicitudFormDraft>,
      invalidateAutoPdf = false
    ) => {
      const shouldResetAutoPdf =
        invalidateAutoPdf && draft.signedPdfGeneratedAutomatically;
      onChange({
        ...draft,
        ...patch,
        ...(shouldResetAutoPdf
          ? { signedPdfFile: null, signedPdfGeneratedAutomatically: false }
          : {})
      });
      setLocalError(null);
    },
    [draft, onChange]
  );

  const toggleWaterService = (code: WaterServiceOption) => {
    const exists = draft.waterServices.includes(code);
    const next = exists
      ? draft.waterServices.filter((c) => c !== code)
      : [...draft.waterServices, code];
    updateDraft({ waterServices: next }, true);
  };

  const toggleSewerService = (code: SewerServiceOption) => {
    const exists = draft.sewerServices.includes(code);
    const next = exists
      ? draft.sewerServices.filter((c) => c !== code)
      : [...draft.sewerServices, code];
    updateDraft({ sewerServices: next }, true);
  };

  const handleUploadSignedPdf = (file: File | undefined) => {
    if (!file) return;
    const validationErr = validateUploadedOfficialPdfFile(file);
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }
    updateDraft({
      signedPdfFile: file,
      signedPdfGeneratedAutomatically: false
    });
    setPdfFeedback(`Documento "${file.name}" adjuntado correctamente.`);
  };

  const handleUploadCroquisImage = async (file: File | undefined) => {
    if (!file) return;
    setIsNormalizingCroquisImage(true);
    setLocalError(null);
    setPdfFeedback(null);
    try {
      const normalized =
        await croquisImageNormalizer.normalizeToCroquisCanvas(file, 800, 500);
      setUploadedCroquisImageName(normalized.fileName);
      updateDraft(
        {
          croquisOrigin: 'UPLOADED_IMAGE',
          mapBackgroundDataUrl: normalized.dataUrl,
          croquisImageDataUrl: normalized.dataUrl
        },
        true
      );
      setPdfFeedback(
        `Imagen de croquis "${normalized.fileName}" ajustada automáticamente al formato oficial EPAA-SERV. Si deseas, puedes agregar nombres de calles encima.`
      );
    } catch (error: unknown) {
      setLocalError(
        error instanceof Error
          ? error.message
          : 'No se pudo cargar la imagen del croquis.'
      );
    } finally {
      setIsNormalizingCroquisImage(false);
    }
  };

  const handleGeneratePrintableBlankTemplate = async (
    action: 'download' | 'preview'
  ) => {
    setIsGeneratingPdf(true);
    setLocalError(null);
    setPdfFeedback(null);

    if (action === 'preview') {
      setPreviewState({
        isOpen: true,
        isLoading: true,
        url: null,
        title: 'Plantilla Imprimible — Solicitud de Servicios Varios (EPAA-SERV)',
        description:
          'Plantilla con tus datos precargados y recuadro de croquis en blanco para imprimir, dibujar a mano, firmar y subir.',
        fileName: `solicitud-epaa-serv-${form.cedula || 'plantilla'}-plantilla-manual.pdf`,
        mimeType: 'application/pdf',
        errorMessage: null
      });
    }

    try {
      const blankTemplateFile = await pdfUseCase.execute({
        form,
        draft,
        includeDrawnSignature: false,
        blankCroquisForManualDrawing: true
      });

      if (action === 'download') {
        triggerFileDownload(blankTemplateFile);
        setPdfFeedback(
          'Plantilla descargada. Imprímela, dibuja el croquis a mano, fírmala, escanéala y súbela en formato PDF.'
        );
      } else {
        openFileInPreviewModal(
          blankTemplateFile,
          'Plantilla EPAA-SERV con espacio de croquis en blanco lista para imprimir y llenar a mano.'
        );
      }
    } catch (error: unknown) {
      const errMsg =
        error instanceof Error
          ? error.message
          : 'No se pudo generar la plantilla imprimible.';
      setLocalError(errMsg);
      if (action === 'preview') {
        setPreviewState((prev) => ({
          ...prev,
          isLoading: false,
          errorMessage: errMsg
        }));
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleGeneratePdf = async (
    action: 'download' | 'preview' | 'attach-signed'
  ) => {
    if (!draft.croquisImageDataUrl) {
      setLocalError(
        'Primero elabora o captura el Croquis de Ubicación para generar el PDF oficial.'
      );
      return;
    }
    if (action === 'attach-signed' && !draft.drawnSignatureDataUrl) {
      setLocalError(
        'Traza tu firma de propietario en el recuadro antes de confirmar el PDF firmado.'
      );
      return;
    }

    setIsGeneratingPdf(true);
    setLocalError(null);
    setPdfFeedback(null);

    if (action === 'preview') {
      setPreviewState({
        isOpen: true,
        isLoading: true,
        url: null,
        title: 'Vista previa — Solicitud de Servicios Varios (EPAA-SERV)',
        description:
          'Verifica los datos, servicios marcados y croquis antes de descargar o firmar.',
        fileName: `solicitud-epaa-serv-${form.cedula || 'borrador'}.pdf`,
        mimeType: 'application/pdf',
        errorMessage: null
      });
    }

    try {
      const includeDrawnSignature = action === 'attach-signed';
      const generatedFile = await pdfUseCase.execute({
        form,
        draft,
        includeDrawnSignature
      });

      if (action === 'download') {
        triggerFileDownload(generatedFile);
        setPdfFeedback(
          'PDF generado y descargado. Fírmalo con FirmaEC o de forma física y súbelo en el recuadro inferior.'
        );
      } else if (action === 'preview') {
        openFileInPreviewModal(
          generatedFile,
          'Borrador oficial EPAA-SERV listo para descargar y firmar.'
        );
      } else {
        updateDraft({
          signedPdfFile: generatedFile,
          signedPdfGeneratedAutomatically: true
        });
        setPdfFeedback(
          `Solicitud oficial "${generatedFile.name}" generada con tu firma y adjuntada al trámite.`
        );
      }
    } catch (error: unknown) {
      const errMsg =
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al generar el PDF de la solicitud.';
      setLocalError(errMsg);
      if (action === 'preview') {
        setPreviewState((prev) => ({
          ...prev,
          isLoading: false,
          errorMessage: errMsg
        }));
      }
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleCroquisExport = useCallback(
    (pngDataUrl: string | null) => {
      if (pngDataUrl === draft.croquisImageDataUrl) return;
      onChange({
        ...draft,
        croquisImageDataUrl: pngDataUrl,
        ...(draft.signedPdfGeneratedAutomatically
          ? { signedPdfFile: null, signedPdfGeneratedAutomatically: false }
          : {})
      });
    },
    [draft, onChange]
  );

  return (
    <div className="solicitud-form-section official-step">
      <div className="solicitud-form-section__header">
        <FilePenLine size={20} />
        <h3>Solicitud de Servicios Varios (EPAA-SERV) y Croquis</h3>
      </div>

      <p className="official-step__subtitle">
        Elige cómo deseas presentar la solicitud oficial firmada por el propietario:
        puedes <strong>generarla digitalmente aquí</strong> (con mapa/croquis interactivo),
        <strong> descargar la plantilla para dibujarla a mano</strong> o{' '}
        <strong>subir tu PDF ya firmado</strong>.
      </p>

      {/* Printable blank template banner (available in both modes) */}
      <div className="official-template-banner">
        <div className="official-template-banner__info">
          <Download size={18} />
          <div>
            <strong>¿Prefieres imprimir y dibujar el croquis a mano?</strong>
            <span>
              Descarga la plantilla oficial EPAA-SERV con tus datos precargados y el
              espacio del croquis en blanco, dibújalo a mano, fírmala y súbela en PDF.
            </span>
          </div>
        </div>
        <div className="official-template-banner__actions">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isGeneratingPdf}
            leftIcon={<Eye size={14} />}
            onClick={() => {
              void handleGeneratePrintableBlankTemplate('preview');
            }}
          >
            Ver Plantilla
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isGeneratingPdf}
            leftIcon={
              isGeneratingPdf ? (
                <Loader2 size={14} className="official-spin" />
              ) : (
                <Download size={14} />
              )
            }
            onClick={() => {
              void handleGeneratePrintableBlankTemplate('download');
            }}
          >
            Descargar Plantilla PDF
          </Button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="official-mode-grid">
        <button
          type="button"
          className={`official-mode-card ${draft.mode === 'TEMPLATE' ? 'official-mode-card--active' : ''}`}
          onClick={() =>
            updateDraft({
              mode: 'TEMPLATE',
              croquisOrigin:
                croquisTab === 'map'
                  ? 'GOOGLE_MAPS'
                  : croquisTab === 'upload'
                    ? 'UPLOADED_IMAGE'
                    : 'FREEHAND'
            })
          }
        >
          <div className="official-mode-card__icon">
            <FilePenLine size={20} />
          </div>
          <div className="official-mode-card__body">
            <strong>Generar Solicitud Digital aquí</strong>
            <span>
              Autocompleta la plantilla EPAA-SERV, dibuja o captura el croquis con
              Google Maps y genera el PDF oficial.
            </span>
          </div>
        </button>

        <button
          type="button"
          className={`official-mode-card ${draft.mode === 'UPLOAD_PDF' ? 'official-mode-card--active' : ''}`}
          onClick={() =>
            updateDraft({
              mode: 'UPLOAD_PDF',
              croquisOrigin: 'EXTERNAL_PDF',
              ...(draft.signedPdfGeneratedAutomatically
                ? { signedPdfFile: null, signedPdfGeneratedAutomatically: false }
                : {})
            })
          }
        >
          <div className="official-mode-card__icon">
            <FileUp size={20} />
          </div>
          <div className="official-mode-card__body">
            <strong>Ya tengo la Solicitud firmada (Subir PDF)</strong>
            <span>
              Adjunta directamente tu especie valorada escaneada o PDF ya firmado
              electrónicamente con FirmaEC.
            </span>
          </div>
        </button>
      </div>

      {/* MODE B: DIRECT PDF UPLOAD */}
      {draft.mode === 'UPLOAD_PDF' && (
        <div className="official-card-block">
          <div className="official-card-block__header">
            <UploadCloud size={18} />
            <h4>1. Subir Solicitud de Servicios Varios Firmada (PDF)</h4>
          </div>

          <div
            className={`official-dropzone ${draft.signedPdfFile ? 'official-dropzone--ready' : ''}`}
            onClick={() => fileInputDirectRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                fileInputDirectRef.current?.click();
              }
            }}
          >
            <input
              ref={fileInputDirectRef}
              type="file"
              accept=".pdf,application/pdf,image/*"
              style={{ display: 'none' }}
              onChange={(e) => handleUploadSignedPdf(e.target.files?.[0])}
            />
            {draft.signedPdfFile ? (
              <div className="official-dropzone__loaded">
                <CheckCircle2 size={28} className="official-icon-success" />
                <div>
                  <strong>{draft.signedPdfFile.name}</strong>
                  <span>
                    {(draft.signedPdfFile.size / 1024).toFixed(1)} KB · Listo para
                    enviar
                  </span>
                </div>
                <div className="official-dropzone__file-actions">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<Eye size={14} />}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (draft.signedPdfFile) {
                        openFileInPreviewModal(
                          draft.signedPdfFile,
                          'Solicitud de Servicios Varios firmada cargada por el usuario.'
                        );
                      }
                    }}
                  >
                    Ver
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 size={14} />}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateDraft({
                        signedPdfFile: null,
                        signedPdfGeneratedAutomatically: false
                      });
                    }}
                  >
                    Quitar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="official-dropzone__empty">
                <UploadCloud size={28} />
                <strong>Haz clic para seleccionar el PDF de tu solicitud firmada</strong>
                <span>Formatos admitidos: PDF (recomendado) o imagen · Máx. 15 MB</span>
              </div>
            )}
          </div>

          {errors.signedPdfFile && (
            <div className="official-alert official-alert--error">
              {errors.signedPdfFile}
            </div>
          )}

          <div className="official-card-block__header" style={{ marginTop: '1.25rem' }}>
            <MapIcon size={18} />
            <h4>2. Ubicación Geográfica del Predio (Opcional)</h4>
          </div>
          <p className="official-block-hint">
            Puedes marcar tu predio en el mapa para guardar sus coordenadas GPS y
            agilizar la visita técnica de inspección.
          </p>
          <MapLocationPicker
            coordinates={draft.coordinates}
            onCoordinatesChange={(coords) => updateDraft({ coordinates: coords })}
            showCaptureAction={false}
          />
        </div>
      )}

      {/* MODE A: INTERACTIVE DIGITAL TEMPLATE */}
      {draft.mode === 'TEMPLATE' && (
        <>
          {/* SECTION 1: SERVICE CHECKLIST */}
          <div className="official-card-block">
            <div className="official-card-block__header">
              <FileCheck2 size={18} />
              <h4>1. Servicios Solicitados y Datos Complementarios</h4>
            </div>

            <div className="official-services-grid">
              <div className="official-service-col">
                <h5>AGUA POTABLE</h5>
                {WATER_SERVICE_OPTIONS.map((opt) => {
                  const checked = draft.waterServices.includes(opt.code);
                  return (
                    <div key={opt.code} className="official-check-group">
                      <label className="official-check-label">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleWaterService(opt.code)}
                        />
                        <span>{opt.label}</span>
                      </label>
                      {opt.code === 'OTROS' && checked && (
                        <input
                          type="text"
                          className="official-inline-input"
                          placeholder="Especifique otro servicio de agua potable..."
                          value={draft.waterOtherDetail}
                          onChange={(e) =>
                            updateDraft({ waterOtherDetail: e.target.value }, true)
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="official-service-col">
                <h5>ALCANTARILLADO</h5>
                {SEWER_SERVICE_OPTIONS.map((opt) => {
                  const checked = draft.sewerServices.includes(opt.code);
                  return (
                    <div key={opt.code} className="official-check-group">
                      <label className="official-check-label">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSewerService(opt.code)}
                        />
                        <span>{opt.label}</span>
                      </label>
                      {opt.code === 'CONEXION_VIVIENDAS' && checked && (
                        <input
                          type="text"
                          className="official-inline-input"
                          placeholder="Ej: 2"
                          value={draft.sewerHousingCount}
                          onChange={(e) =>
                            updateDraft({ sewerHousingCount: e.target.value }, true)
                          }
                        />
                      )}
                      {opt.code === 'CAJA_POZOS' && checked && (
                        <input
                          type="text"
                          className="official-inline-input"
                          placeholder="N° de pozos"
                          value={draft.sewerPitCount}
                          onChange={(e) =>
                            updateDraft({ sewerPitCount: e.target.value }, true)
                          }
                        />
                      )}
                      {opt.code === 'OTROS' && checked && (
                        <input
                          type="text"
                          className="official-inline-input"
                          placeholder="Especifique otro servicio de alcantarillado..."
                          value={draft.sewerOtherDetail}
                          onChange={(e) =>
                            updateDraft({ sewerOtherDetail: e.target.value }, true)
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {errors.services && (
              <div className="official-alert official-alert--error">
                {errors.services}
              </div>
            )}

            <div className="official-extra-fields">
              <label className="official-field">
                <span>N° de Casa / Predio (Opcional)</span>
                <input
                  type="text"
                  placeholder="Ej: N12-45 o S/N"
                  value={draft.houseNumber}
                  onChange={(e) =>
                    updateDraft({ houseNumber: e.target.value }, true)
                  }
                />
              </label>

              <label className="official-field">
                <span>Teléfono de Domicilio (Opcional)</span>
                <input
                  type="text"
                  placeholder="Ej: 062906823"
                  value={draft.homePhone}
                  onChange={(e) => updateDraft({ homePhone: e.target.value }, true)}
                />
              </label>
            </div>

            <label className="official-check-label official-lot-check">
              <input
                type="checkbox"
                checked={draft.lotOver5000m2}
                onChange={(e) =>
                  updateDraft({ lotOver5000m2: e.target.checked }, true)
                }
              />
              <span>Mi lote es superior a 5.000 m²</span>
            </label>

            {draft.lotOver5000m2 && (
              <div className="official-alert official-alert--info">
                <Info size={16} />
                <span>
                  Conforme al formulario EPAA-SERV, para lotes superiores a 5.000 m²
                  deberás adjuntar copia actualizada del informe del Municipio de
                  Antonio Ante.
                </span>
              </div>
            )}
          </div>

          {/* SECTION 2: CROQUIS EDITOR (GOOGLE MAPS + FREEHAND + STREET TEXT LABELS) */}
          <div className="official-card-block">
            <div className="official-card-block__header">
              <MapIcon size={18} />
              <h4>2. Croquis de Ubicación (Mapa + Etiquetas de Calles / Dibujo)</h4>
            </div>

            <div className="official-croquis-tabs">
              <button
                type="button"
                className={`official-tab-btn ${croquisTab === 'map' ? 'official-tab-btn--active' : ''}`}
                onClick={() => {
                  setCroquisTab('map');
                  updateDraft({ croquisOrigin: 'GOOGLE_MAPS' });
                }}
              >
                <MapIcon size={15} />
                <span>Mapa (Google / Gratuito) + Calles</span>
              </button>
              <button
                type="button"
                className={`official-tab-btn ${croquisTab === 'freehand' ? 'official-tab-btn--active' : ''}`}
                onClick={() => {
                  setCroquisTab('freehand');
                  setUploadedCroquisImageName(null);
                  updateDraft({
                    croquisOrigin: 'FREEHAND',
                    mapBackgroundDataUrl: null
                  });
                }}
              >
                <Pencil size={15} />
                <span>Dibujar a mano alzada</span>
              </button>
              <button
                type="button"
                className={`official-tab-btn ${croquisTab === 'upload' ? 'official-tab-btn--active' : ''}`}
                onClick={() => {
                  setCroquisTab('upload');
                  updateDraft({ croquisOrigin: 'UPLOADED_IMAGE' });
                }}
              >
                <ImagePlus size={15} />
                <span>Subir imagen de croquis (JPG / PNG)</span>
              </button>
            </div>

            {croquisTab === 'map' && (
              <MapLocationPicker
                coordinates={draft.coordinates}
                onCoordinatesChange={(coords) => updateDraft({ coordinates: coords })}
                onMapCaptured={({ dataUrl, coordinates }) => {
                  setUploadedCroquisImageName(null);
                  updateDraft(
                    {
                      mapBackgroundDataUrl: dataUrl,
                      coordinates,
                      croquisOrigin: 'GOOGLE_MAPS'
                    },
                    true
                  );
                }}
              />
            )}

            {croquisTab === 'upload' && (
              <div
                className={`official-dropzone ${uploadedCroquisImageName ? 'official-dropzone--ready' : ''}`}
                onClick={() => fileInputCroquisImageRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    fileInputCroquisImageRef.current?.click();
                  }
                }}
              >
                <input
                  ref={fileInputCroquisImageRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    void handleUploadCroquisImage(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                {isNormalizingCroquisImage ? (
                  <div className="official-dropzone__empty">
                    <Loader2 size={24} className="official-spin" />
                    <strong>Ajustando imagen al recuadro oficial del croquis...</strong>
                  </div>
                ) : uploadedCroquisImageName && draft.mapBackgroundDataUrl ? (
                  <div className="official-dropzone__loaded">
                    <CheckCircle2 size={24} className="official-icon-success" />
                    <div>
                      <strong>{uploadedCroquisImageName}</strong>
                      <span>
                        Ajustada automáticamente al recuadro del PDF · Puedes
                        reemplazarla o agregar etiquetas encima abajo
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      leftIcon={<ImagePlus size={14} />}
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputCroquisImageRef.current?.click();
                      }}
                    >
                      Cambiar imagen
                    </Button>
                  </div>
                ) : (
                  <div className="official-dropzone__empty">
                    <ImagePlus size={26} />
                    <strong>
                      Haz clic para subir tu dibujo o foto del croquis
                    </strong>
                    <span>
                      PNG, JPG o WEBP (máx. 10 MB) · Se adaptará automáticamente sin
                      deformarse al recuadro &quot;CROQUIS DE UBICACIÓN&quot; del PDF
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="official-croquis-editor-wrap">
              <CroquisEditor
                mapBackgroundDataUrl={
                  croquisTab === 'freehand' ? null : draft.mapBackgroundDataUrl
                }
                removeBackgroundLabel={
                  croquisTab === 'upload' ? 'Quitar imagen' : 'Quitar mapa'
                }
                onRemoveMapBackground={() => {
                  setUploadedCroquisImageName(null);
                  setCroquisTab('freehand');
                  updateDraft(
                    {
                      mapBackgroundDataUrl: null,
                      croquisOrigin: 'FREEHAND'
                    },
                    true
                  );
                }}
                onCroquisExport={handleCroquisExport}
              />
            </div>

            {errors.croquis && (
              <div className="official-alert official-alert--error">
                {errors.croquis}
              </div>
            )}
          </div>

          {/* SECTION 3: SIGNATURE & OFFICIAL PDF GENERATION (BOTH OPTIONS) */}
          <div className="official-card-block">
            <div className="official-card-block__header">
              <PenTool size={18} />
              <h4>3. Firma del Propietario y Documento Oficial PDF</h4>
            </div>

            <div className="official-signature-modes">
              <button
                type="button"
                className={`official-sig-option ${draft.signatureMode === 'DOWNLOAD_AND_UPLOAD_SIGNED' ? 'official-sig-option--active' : ''}`}
                onClick={() =>
                  updateDraft({
                    signatureMode: 'DOWNLOAD_AND_UPLOAD_SIGNED',
                    ...(draft.signedPdfGeneratedAutomatically
                      ? { signedPdfFile: null, signedPdfGeneratedAutomatically: false }
                      : {})
                  })
                }
              >
                <Download size={16} />
                <div>
                  <strong>Descargar PDF → Firmar (FirmaEC o físico) → Subir</strong>
                  <span>Recomendado para máxima validez con firma electrónica FirmaEC.</span>
                </div>
              </button>

              <button
                type="button"
                className={`official-sig-option ${draft.signatureMode === 'DRAWN_SIGNATURE' ? 'official-sig-option--active' : ''}`}
                onClick={() =>
                  updateDraft({
                    signatureMode: 'DRAWN_SIGNATURE',
                    ...(!draft.signedPdfGeneratedAutomatically
                      ? { signedPdfFile: null }
                      : {})
                  })
                }
              >
                <PenTool size={16} />
                <div>
                  <strong>Firmar directamente en pantalla y generar PDF</strong>
                  <span>Traza tu firma aquí y adjunta automáticamente la solicitud lista.</span>
                </div>
              </button>
            </div>

            {draft.signatureMode === 'DOWNLOAD_AND_UPLOAD_SIGNED' ? (
              <div className="official-sign-flow">
                <div className="official-sign-actions">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isGeneratingPdf || !draft.croquisImageDataUrl}
                    leftIcon={
                      isGeneratingPdf ? (
                        <Loader2 size={14} className="official-spin" />
                      ) : (
                        <Download size={14} />
                      )
                    }
                    onClick={() => handleGeneratePdf('download')}
                  >
                    1. Descargar Solicitud PDF
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isGeneratingPdf || !draft.croquisImageDataUrl}
                    leftIcon={<Eye size={14} />}
                    onClick={() => handleGeneratePdf('preview')}
                  >
                    Vista Previa PDF
                  </Button>
                </div>

                <div
                  className={`official-dropzone ${draft.signedPdfFile ? 'official-dropzone--ready' : ''}`}
                  onClick={() => fileInputSignedRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      fileInputSignedRef.current?.click();
                    }
                  }}
                >
                  <input
                    ref={fileInputSignedRef}
                    type="file"
                    accept=".pdf,application/pdf,image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleUploadSignedPdf(e.target.files?.[0])}
                  />
                  {draft.signedPdfFile ? (
                    <div className="official-dropzone__loaded">
                      <CheckCircle2 size={24} className="official-icon-success" />
                      <div>
                        <strong>{draft.signedPdfFile.name}</strong>
                        <span>
                          {(draft.signedPdfFile.size / 1024).toFixed(1)} KB ·
                          Solicitud firmada lista para enviar
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={<Eye size={14} />}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (draft.signedPdfFile) {
                            openFileInPreviewModal(
                              draft.signedPdfFile,
                              'Solicitud oficial firmada lista para adjuntar al trámite.'
                            );
                          }
                        }}
                      >
                        Ver PDF
                      </Button>
                    </div>
                  ) : (
                    <div className="official-dropzone__empty">
                      <UploadCloud size={24} />
                      <strong>2. Subir Solicitud Firmada (FirmaEC o escaneada)</strong>
                      <span>Haz clic aquí para cargar el PDF firmado · Máx. 15 MB</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="official-sign-flow">
                <SignaturePad
                  signatureDataUrl={draft.drawnSignatureDataUrl}
                  ownerIdNumber={form.cedula}
                  onChange={(sig) =>
                    updateDraft({ drawnSignatureDataUrl: sig }, true)
                  }
                />

                <div className="official-sign-actions">
                  <Button
                    type="button"
                    variant="success"
                    size="sm"
                    disabled={
                      isGeneratingPdf ||
                      !draft.croquisImageDataUrl ||
                      !draft.drawnSignatureDataUrl
                    }
                    leftIcon={
                      isGeneratingPdf ? (
                        <Loader2 size={14} className="official-spin" />
                      ) : (
                        <FileCheck2 size={14} />
                      )
                    }
                    onClick={() => handleGeneratePdf('attach-signed')}
                  >
                    {draft.signedPdfFile
                      ? 'Regenerar Solicitud PDF Firmada'
                      : 'Generar y Adjuntar Solicitud PDF Firmada'}
                  </Button>

                  {draft.signedPdfFile && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={<Eye size={14} />}
                        onClick={() => {
                          if (draft.signedPdfFile) {
                            openFileInPreviewModal(
                              draft.signedPdfFile,
                              'Solicitud oficial EPAA-SERV generada con firma digital en pantalla.'
                            );
                          }
                        }}
                      >
                        Vista Previa
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leftIcon={<Download size={14} />}
                        onClick={() => {
                          if (draft.signedPdfFile) {
                            triggerFileDownload(draft.signedPdfFile);
                          }
                        }}
                      >
                        Descargar copia
                      </Button>
                    </>
                  )}
                </div>

                {draft.signedPdfFile && (
                  <div className="official-alert official-alert--success">
                    <CheckCircle2 size={16} />
                    <span>
                      PDF oficial listo y adjunto:{' '}
                      <strong>{draft.signedPdfFile.name}</strong> (
                      {(draft.signedPdfFile.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                )}
              </div>
            )}

            {errors.drawnSignature && (
              <div className="official-alert official-alert--error">
                {errors.drawnSignature}
              </div>
            )}
            {errors.signedPdfFile && (
              <div className="official-alert official-alert--error">
                {errors.signedPdfFile}
              </div>
            )}
          </div>
        </>
      )}

      {pdfFeedback && (
        <div className="official-alert official-alert--success">
          <CheckCircle2 size={16} />
          <span>{pdfFeedback}</span>
        </div>
      )}
      {localError && (
        <div className="official-alert official-alert--error">{localError}</div>
      )}

      <DocumentPreviewModal
        isOpen={previewState.isOpen}
        onClose={handleClosePreviewModal}
        documentUrl={previewState.url}
        title={previewState.title}
        description={previewState.description}
        fileName={previewState.fileName}
        mimeType={previewState.mimeType}
        isLoading={previewState.isLoading}
        loadingMessage="Generando vista previa oficial EPAA-SERV..."
        errorMessage={previewState.errorMessage}
        onOpenExternal={
          previewState.url
            ? () => {
              if (previewState.url) {
                window.open(previewState.url, '_blank', 'noopener,noreferrer');
              }
            }
            : undefined
        }
        width='md'
      />
    </div>
  );
};
