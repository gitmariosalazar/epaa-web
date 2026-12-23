// ============================================================
// PRESENTATION — SolicitudNuevaPage (5-step wizard)
//
// CLEAN ARCHITECTURE:
//   - tramiteId comes from URL (:tramiteId param) — each tramite
//     is an independent process with its own requisitos.
//   - GetTramiteByIdUseCase loads the exact requirements.
//   - DocumentUploadCard handles per-document upload (SRP).
//   - ValidateDocumentoUseCase enforces business rules.
//   - DocumentosMap state owned here as orchestrator (SRP).
//
// SOLID:
//   - SRP: wizard orchestrates steps, doesn't know upload logic.
//   - OCP: add new tramites by adding to TramitesCatalog, not here.
//   - DIP: depends on Tramite domain type, not on implementations.
// ============================================================

import React, { useCallback, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import {
  Droplets,
  ChevronRight,
  ChevronLeft,
  Check,
  ArrowLeft,
  AlertTriangle
} from 'lucide-react';
import { useTramiteById } from '@/modules/tramites/presentation/context/TramitesContext';
import type { DocumentosMap } from '@/modules/tramites/domain/models/DocumentoAdjunto';
import '../styles/SolicitudNuevaPage.css';
import { useAuth } from '@/shared/presentation/context/AuthContext';
import { DocumentsStep } from './solicitud-nueva/DocumentsStep';
import { PersonalDataStep } from './solicitud-nueva/PersonalDataStep';
import { OfficialSolicitudStep } from './solicitud-nueva/OfficialSolicitudStep';
import { SolicitudSuccess } from './solicitud-nueva/SolicitudSuccess';
import { StepIndicator } from './solicitud-nueva/StepIndicator';
import { SummaryStep } from './solicitud-nueva/SummaryStep';
import { DEFAULT_TRAMITE_ID, INITIAL_FORM, STEPS } from './solicitud-nueva/constants';
import {
  mapRequisitoIdToDbId,
  resolveRequisitoDescription
} from './solicitud-nueva/helpers';
import type { SolicitudForm } from './solicitud-nueva/types';
import { useSolicitudFormSetup } from './solicitud-nueva/useSolicitudFormSetup';
import {
  OFFICIAL_SOLICITUD_DOCUMENT_DESCRIPTION,
  OFFICIAL_SOLICITUD_DOCUMENT_TYPE_ID,
  type OfficialSolicitudFormDraft
} from '../../domain/models/OfficialSolicitudForm';
import {
  buildOfficialSolicitudMetadata,
  createInitialOfficialSolicitudDraft
} from '../../domain/policies/OfficialSolicitudFormPolicy';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { ValidateSolicitudStepUseCase } from '../../application/usecases/ValidateSolicitudStepUseCase';
import { SubmitWithDocumentsUseCase } from '../../application/usecases/SubmitWithDocumentsUseCase';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import type {
  SolicitudConnectionType,
  SubmitWithDocumentsRequest,
  SubmitDocumentItem
} from '../../domain/dto/submit-with-documents.request';

// ── Main page ────────────────────────────────────────────────
export const SolicitudNuevaPage: React.FC = () => {
  // OCP: tramiteId from URL — new tramite types need zero changes here
  const { tramiteId = DEFAULT_TRAMITE_ID } = useParams<{
    tramiteId?: string;
  }>();
  const navigate = useNavigate();

  const { tramite, isLoading: tramiteLoading } = useTramiteById(tramiteId);

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<SolicitudForm>(INITIAL_FORM);
  const [officialSolicitudDraft, setOfficialSolicitudDraft] =
    useState<OfficialSolicitudFormDraft>(() =>
      createInitialOfficialSolicitudDraft(undefined, null)
    );
  const [hasCustomizedOfficialDraft, setHasCustomizedOfficialDraft] =
    useState(false);
  const [documentos, setDocumentos] = useState<DocumentosMap>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestNumber, setRequestNumber] = useState<string | null>(null);
  const [createdSolicitudId, setCreatedSolicitudId] = useState<string | null>(
    null
  );

  const validateStepUseCase = React.useMemo(() => new ValidateSolicitudStepUseCase(), []);

  const { user: authUser } = useAuth();
  useSolicitudFormSetup(form, setForm, authUser, tramite);

  const handlePrevStep = useCallback(() => {
    setErrors({});
    setIsModalOpen(false);
    setStep((s) => s - 1);
  }, []);

  const handleNextStep = useCallback(() => {
    const res = validateStepUseCase.execute(
      step,
      form,
      tramite,
      documentos,
      officialSolicitudDraft
    );
    if (!res.valid) {
      setErrors(res.errors);
      setIsModalOpen(true);
      return;
    }

    if (step === 1 && !hasCustomizedOfficialDraft) {
      setOfficialSolicitudDraft(
        createInitialOfficialSolicitudDraft(
          typeof form.detalles?.tipo_acometida === 'string'
            ? form.detalles.tipo_acometida
            : undefined,
          tramite
        )
      );
    }

    setErrors({});
    setIsModalOpen(false);
    setStep((s) => s + 1);
  }, [
    step,
    form,
    tramite,
    documentos,
    officialSolicitudDraft,
    hasCustomizedOfficialDraft,
    validateStepUseCase
  ]);

  // DIP: handlers only use DocumentoAdjunto domain type
  const handleAttach = useCallback((requisitoId: string, file: File) => {
    setDocumentos((prev) => ({
      ...prev,
      [requisitoId]: { requisitoId, file, estado: 'pendiente' }
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[requisitoId];
      return copy;
    });
    setIsModalOpen(false);
  }, []);

  const handleRemove = useCallback((requisitoId: string) => {
    setDocumentos((prev) => {
      const n = { ...prev };
      delete n[requisitoId];
      return n;
    });
    setIsModalOpen(false);
  }, []);

  const handleViewRequest = useCallback(() => {
    if (createdSolicitudId) navigate(`/solicitudes/${createdSolicitudId}`);
  }, [createdSolicitudId, navigate]);

  const handleSubmit = async () => {
    if (!tramite) return;
    setIsSubmitting(true);
    try {
      const documentsPayload: SubmitDocumentItem[] = [];

      if (officialSolicitudDraft.signedPdfFile) {
        documentsPayload.push({
          documentTypeId: OFFICIAL_SOLICITUD_DOCUMENT_TYPE_ID,
          fileUrl: '',
          originalName: officialSolicitudDraft.signedPdfFile.name,
          mimeType:
            officialSolicitudDraft.signedPdfFile.type || 'application/pdf',
          sizeInBytes: officialSolicitudDraft.signedPdfFile.size,
          descriptionAdditional: OFFICIAL_SOLICITUD_DOCUMENT_DESCRIPTION,
          file: officialSolicitudDraft.signedPdfFile
        });
      }

      Object.values(documentos).forEach((doc) => {
        const dbId = mapRequisitoIdToDbId(doc.requisitoId, tramite);
        const descriptionAdditional = resolveRequisitoDescription(
          doc.requisitoId,
          tramite
        );
        documentsPayload.push({
          documentTypeId: dbId,
          fileUrl: '',
          originalName: doc.file.name,
          mimeType: doc.file.type,
          sizeInBytes: doc.file.size,
          descriptionAdditional,
          file: doc.file
        });
      });

      const selectedConnectionType = form.detalles?.tipo_acometida;
      const connectionTypeVal: SolicitudConnectionType =
        selectedConnectionType === 'AGUA_POTABLE' ||
        selectedConnectionType === 'ALCANTARILLADO'
          ? selectedConnectionType
          : tramite.categoria === 'alcantarillado'
            ? 'ALCANTARILLADO'
            : 'AGUA_POTABLE';

      const useType = (form.detalles?.tipo_uso || '').toLowerCase();
      let propertyUseVal = 'RESIDENCIAL';
      if (useType.includes('comercial')) propertyUseVal = 'COMERCIAL';
      else if (useType.includes('industrial')) propertyUseVal = 'INDUSTRIAL';

      const callePrincipal = form.detalles?.calle_principal || '';
      const calleSecundaria = form.detalles?.calle_secundaria || '';
      const barrio = form.detalles?.barrio || '';
      const parroquia = form.detalles?.parroquia || '';
      const fullAddress = `${callePrincipal}${calleSecundaria ? ` y ${calleSecundaria}` : ''}, Sector: ${barrio}, Parroquia: ${parroquia}`;

      const additionalInfo = {
        nombres: form.nombres,
        apellidos: form.apellidos,
        email: form.email,
        telefono: form.telefono,
        referencia: form.detalles?.referencia || '',
        diametro_solicitado: form.detalles?.diametro_solicitado || '',
        observaciones: form.detalles?.observaciones || '',
        canal_ingreso: 'PRESENCIAL',
        solicitud_oficial: buildOfficialSolicitudMetadata(officialSolicitudDraft)
      };

      const requestDto: SubmitWithDocumentsRequest = {
        clientId: form.cedula,
        userId: authUser?.userId || '',
        personType: form.tipo_persona === 'JURIDICA' ? 'JURIDICA' : 'NATURAL',
        connectionType: connectionTypeVal,
        propertyUse: propertyUseVal,
        address: fullAddress,
        cadastralKey: form.detalles?.clave_catastral || '',
        longitude: officialSolicitudDraft.coordinates?.lng ?? null,
        latitude: officialSolicitudDraft.coordinates?.lat ?? null,
        additionalInfo,
        documents: documentsPayload,
        intakeChannel: 'PRESENCIAL'
      };

      const useCase = new SubmitWithDocumentsUseCase(new SolicitudRepositoryImpl());
      const response = await useCase.execute(requestDto);

      if (response && response.solicitudId) {
        setCreatedSolicitudId(response.solicitudId);
        setRequestNumber(response.numeroSolicitud);
      }

      setSubmitted(true);
    } catch (error) {
      const err = error as Error;
      console.error('Error al enviar la solicitud:', err);
      alert(err.message || 'Error al enviar la solicitud. Intente de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const docsSubidos = Object.keys(documentos).length;
  const docsTotal =
    tramite?.requisitos.filter((r) => r.obligatorio).length ?? 0;
  const allDocsReady = docsSubidos >= docsTotal;

  // ── Loading state ──
  if (tramiteLoading) {
    return (
      <PageLayout>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            color: 'var(--text-muted)',
            gap: '0.75rem'
          }}
        >
          <Droplets size={24} />
          <span>Cargando proceso...</span>
        </div>
      </PageLayout>
    );
  }



  if (submitted) {
    const submittedAddress = [
      form.detalles?.calle_principal,
      form.detalles?.calle_secundaria
        ? `y ${form.detalles.calle_secundaria}`
        : '',
      form.detalles?.barrio ? `Sector ${form.detalles.barrio}` : '',
      form.detalles?.parroquia ? `Parroquia ${form.detalles.parroquia}` : ''
    ]
      .filter(Boolean)
      .join(', ');
    const submittedClientName = [form.nombres, form.apellidos]
      .filter(Boolean)
      .join(' ')
      .trim();

    return (
      <SolicitudSuccess
        tramite={tramite}
        docsSubidos={docsSubidos}
        requestNumber={requestNumber}
        createdSolicitudId={createdSolicitudId}
        clientId={form.cedula}
        clientFullName={submittedClientName || null}
        address={submittedAddress || null}
        onGoDetail={handleViewRequest}
        onGoToTramites={() => navigate('/tramites')}
        onCreateAnother={() => {
          setSubmitted(false);
          setStep(1);
          setForm(INITIAL_FORM);
          setOfficialSolicitudDraft(
            createInitialOfficialSolicitudDraft(undefined, tramite)
          );
          setHasCustomizedOfficialDraft(false);
          setDocumentos({});
          setRequestNumber(null);
          setCreatedSolicitudId(null);
        }}
      />
    );
  }

  return (
    <PageLayout
      header={
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Button
            variant="dashed"
            size="xs"
            leftIcon={<ArrowLeft size={16} />}
            onClick={() => navigate(-1)}
            id="btn-back-wizard"
          >
            Atrás
          </Button>
          <h2
            style={{
              margin: 0,
              fontSize: '1.1rem',
              fontWeight: 700,
              color: 'var(--text-main)'
            }}
          >
            Nueva Solicitud — {tramite?.nombre ?? 'Acometida'}
          </h2>
        </div>
      }
      footer={
        <div className="solicitud-nav-footer">
          <div className="solicitud-nav-footer-inner">
            {step > 1 && (
              <Button
                id="btn-prev-step"
                variant="dashed"
                size="xs"
                onClick={handlePrevStep}
                leftIcon={<ChevronLeft size={18} />}
              >
                Anterior
              </Button>
            )}
            <div style={{ flex: 1 }} />
            {step < 4 ? (
              <Button
                id="btn-next-step"
                variant="dashed"
                size="xs"
                onClick={handleNextStep}
                rightIcon={<ChevronRight size={18} />}
              >
                Continuar
              </Button>
            ) : (
              <Button
                id="btn-submit-solicitud"
                variant="dashed"
                size="xs"
                isLoading={isSubmitting}
                onClick={handleSubmit}
                leftIcon={!isSubmitting ? <Check size={18} /> : undefined}
              >
                Enviar Solicitud
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="solicitud-wizard-container">
        <div className="solicitud-steps-sticky-container">
          <StepIndicator step={step} steps={STEPS} />
        </div>

        <div className="request-container">
          <div className="solicitud-step-content-wrapper">
            {step === 1 && (
              <PersonalDataStep
                form={form}
                tramite={tramite}
                onDetallesChange={(newDetalles) => {
                  setForm((prev) => ({ ...prev, detalles: newDetalles }));
                  setErrors({});
                  setIsModalOpen(false);
                }}
                onFormChange={(updatedFields) => {
                  setForm((prev) => ({ ...prev, ...updatedFields }));
                  setErrors({});
                  setIsModalOpen(false);
                }}
                errors={errors}
              />
            )}

            {step === 2 && (
              <OfficialSolicitudStep
                form={form}
                draft={officialSolicitudDraft}
                onChange={(nextDraft) => {
                  setHasCustomizedOfficialDraft(true);
                  setOfficialSolicitudDraft(nextDraft);
                  setErrors({});
                  setIsModalOpen(false);
                }}
                errors={errors}
              />
            )}

            {step === 3 && tramite && (
              <DocumentsStep
                tramite={tramite}
                documentos={documentos}
                onAttach={handleAttach}
                onRemove={handleRemove}
              />
            )}

            {step === 4 && (
              <SummaryStep
                form={form}
                tramite={tramite ?? undefined}
                documentos={documentos}
                officialSolicitudDraft={officialSolicitudDraft}
                allDocsReady={allDocsReady}
                docsSubidos={docsSubidos}
                docsTotal={docsTotal}
              />
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Campos Requeridos Incompletos"
        size="sm"
        footer={
          <Button variant="dashed" size="xs" onClick={() => setIsModalOpen(false)}>
            Entendido
          </Button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0.5rem 0' }}>
          <div style={{ display: 'flex', gap: '0.75rem', color: 'var(--error)' }}>
            <AlertTriangle size={32} style={{ flexShrink: 0, color: 'var(--error)' }} />
            <div>
              <p style={{ margin: 0, fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-main)' }}>
                No se puede avanzar al siguiente paso
              </p>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Por favor complete la siguiente información obligatoria:
              </p>
            </div>
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {Object.values(errors).map((err, idx) => (
              <li key={idx} style={{ color: 'var(--text-main)' }}>
                {err}
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </PageLayout>
  );
};
