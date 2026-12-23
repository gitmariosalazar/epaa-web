import { useState, useEffect, useCallback, useMemo } from 'react';
import { AttachGeneratedContractDocumentsUseCase } from '../../application/usecases/AttachGeneratedContractDocumentsUseCase';
import { GenerateContractUseCase } from '../../application/usecases/GenerateContractUseCase';
import { GenerateServiceContractPdfUseCase } from '../../application/usecases/GenerateServiceContractPdfUseCase';
import { GetRequestDetailByRequestIdOrNumberUseCase } from '../../application/usecases/GetRequestDetailByRequestIdOrNumberUseCase';
import { ResolveTariffByPropertyUseUseCase } from '../../application/usecases/ResolveTariffByPropertyUseUseCase';
import type { InspectionReportResponse } from '../../domain/dto/WorkOrderReportResponse';
import {
  buildServiceContractDocumentPayload,
  extractContractDocumentDefaults
} from '../../domain/mappers/ServiceContractDocumentMapper';
import {
  DEFAULT_EPAA_DELEGATE_NAME,
  DEFAULT_EPAA_LEGAL_REPRESENTATIVE,
  SERVICE_CONTRACT_DESCRIPTORS,
  type ContractModality,
  type ContractTemplateDescriptor,
  type ServiceContractType,
  type WaterConnectionDiameterOption
} from '../../domain/models/ServiceContractDocument';
import type { RequestDetailByClientResponse } from '../../domain/models/Solicitud';
import type { TariffCategory } from '../../domain/models/TariffCategory';
import type { ServiceContractPdfGeneratorPort } from '../../domain/ports/ServiceContractPdfPort';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';
import { StaticTariffCategoryRepository } from '../../infrastructure/repositories/StaticTariffCategoryRepository';
import { WorkOrderRepositoryImpl } from '../../infrastructure/repositories/WorkOrderRepositoryImpl';
import { createDefaultServiceContractPdfGenerator } from '../../infrastructure/templates/contracts';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';

export interface GenerateContractViewModelDependencies {
  readonly generateContractUseCase?: GenerateContractUseCase;
  readonly attachGeneratedContractDocumentsUseCase?: AttachGeneratedContractDocumentsUseCase;
  readonly resolveTariffUseCase?: ResolveTariffByPropertyUseUseCase;
  readonly getRequestDetailUseCase?: GetRequestDetailByRequestIdOrNumberUseCase;
  readonly contractPdfGeneratorPort?: ServiceContractPdfGeneratorPort;
  readonly generateServiceContractPdfUseCase?: GenerateServiceContractPdfUseCase;
  readonly fetchInspectionReport?: (
    requestNumber: string
  ) => Promise<InspectionReportResponse | null>;
}

export interface UseGenerateContractViewModelProps {
  readonly isOpen: boolean;
  readonly solicitudId: string;
  readonly solicitudNumero?: string;
  readonly generatorId: string;
  readonly propertyUse?: string | null;
  readonly defaultMaterialCost?: number;
  readonly defaultLaborCost?: number;
  readonly solicitud?: RequestDetailByClientResponse | null;
  readonly onSuccess: () => void;
  readonly onClose: () => void;
  readonly dependencies?: GenerateContractViewModelDependencies;
}

interface TariffResolutionSnapshot {
  readonly key: string;
  readonly categories: readonly TariffCategory[];
  readonly resolvedTariff: TariffCategory | null;
  readonly effectivePropertyUse: string;
}

interface ContractPdfContextSnapshot {
  readonly key: string;
  readonly solicitud: RequestDetailByClientResponse | null;
  readonly inspectionReport: InspectionReportResponse | null;
  readonly recommendedContractTypes: readonly ServiceContractType[];
}

export interface ContractPdfPreviewState {
  readonly isOpen: boolean;
  readonly contractType: ServiceContractType | null;
  readonly blobUrl: string | null;
  readonly fileName: string;
  readonly title: string;
  readonly description: string;
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
}

const INITIAL_PREVIEW_STATE: ContractPdfPreviewState = {
  isOpen: false,
  contractType: null,
  blobUrl: null,
  fileName: 'contrato-epaa.pdf',
  title: 'Vista previa de contrato',
  description: '',
  isLoading: false,
  errorMessage: null
};

const createDefaultDependencies = (
  overrides?: GenerateContractViewModelDependencies
) => {
  const solicitudRepository =
    overrides?.generateContractUseCase && overrides?.getRequestDetailUseCase
      ? null
      : new SolicitudRepositoryImpl();

  const pdfGeneratorPort =
    overrides?.contractPdfGeneratorPort ??
    createDefaultServiceContractPdfGenerator();

  const workOrderRepository = overrides?.fetchInspectionReport
    ? null
    : new WorkOrderRepositoryImpl();

  return {
    generateContractUseCase:
      overrides?.generateContractUseCase ??
      new GenerateContractUseCase(
        solicitudRepository ?? new SolicitudRepositoryImpl()
      ),
    attachGeneratedContractDocumentsUseCase:
      overrides?.attachGeneratedContractDocumentsUseCase ??
      new AttachGeneratedContractDocumentsUseCase(
        solicitudRepository ?? new SolicitudRepositoryImpl()
      ),
    getRequestDetailUseCase:
      overrides?.getRequestDetailUseCase ??
      new GetRequestDetailByRequestIdOrNumberUseCase(
        solicitudRepository ?? new SolicitudRepositoryImpl()
      ),
    resolveTariffUseCase:
      overrides?.resolveTariffUseCase ??
      new ResolveTariffByPropertyUseUseCase(
        new StaticTariffCategoryRepository()
      ),
    contractPdfGeneratorPort: pdfGeneratorPort,
    generateServiceContractPdfUseCase:
      overrides?.generateServiceContractPdfUseCase ??
      new GenerateServiceContractPdfUseCase(pdfGeneratorPort),
    fetchInspectionReport:
      overrides?.fetchInspectionReport ??
      (async (requestNumber: string): Promise<InspectionReportResponse | null> => {
        try {
          return await (
            workOrderRepository ?? new WorkOrderRepositoryImpl()
          ).getWorkOrderInspectionDetailByOrderCodeOrRequestNumber(
            requestNumber
          );
        } catch {
          return null;
        }
      })
  };
};

const getErrorMessage = (error: unknown, fallback: string): string => {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string' &&
    error.message.trim()
  ) {
    return error.message;
  }
  return fallback;
};

function triggerBrowserFileDownload(file: File): void {
  const objectUrl = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
}

/**
 * useGenerateContractViewModel — Presentation ViewModel (MVVM + SRP + DIP)
 *
 * Manages contract generation form state, automatic tariff ID resolution from
 * the solicitud's `usoPredio`, official PDF template generation (EPAA-AA-FCO-07
 * Agua Potable & EPAA-AA-FCO-08 Canalización), and backend contract creation.
 * Strict TypeScript: zero `any`.
 */
export const useGenerateContractViewModel = ({
  isOpen,
  solicitudId,
  solicitudNumero = '',
  generatorId,
  propertyUse,
  defaultMaterialCost,
  defaultLaborCost,
  solicitud: initialSolicitud = null,
  onSuccess,
  onClose,
  dependencies
}: UseGenerateContractViewModelProps) => {
  const [resolvedDeps] = useState(() =>
    createDefaultDependencies(dependencies)
  );

  // ── Core contract form fields ──
  const [contractNumber, setContractNumber] = useState('');
  const [materialCost, setMaterialCost] = useState(() =>
    String(defaultMaterialCost ?? '')
  );
  const [laborCost, setLaborCost] = useState(() =>
    String(defaultLaborCost ?? '')
  );
  const [connectionFee, setConnectionFee] = useState('');
  const [manualTariffId, setManualTariffId] = useState('');
  const [loading, setLoading] = useState(false);

  // ── Basic PDF document fields (pre-filled from solicitud + inspection report) ──
  const [contractModality, setContractModality] =
    useState<ContractModality>('INICIAL');
  const [ivaAmount, setIvaAmount] = useState('0.00');
  const [commercializationFee, setCommercializationFee] = useState('1.00');
  const [parish, setParish] = useState('');
  const [sector, setSector] = useState('');
  const [street, setStreet] = useState('');
  const [reference, setReference] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [roadSurfaceNote, setRoadSurfaceNote] = useState(
    'Tierra, empedrado, adoquín, cemento y asfalto'
  );
  const [waterDiameter, setWaterDiameter] =
    useState<WaterConnectionDiameterOption>('1/2"');
  const [sewerDimension, setSewerDimension] = useState('160 mm');
  const [familyLoads, setFamilyLoads] = useState('0.00');
  const [legalRepresentative, setLegalRepresentative] = useState(
    DEFAULT_EPAA_LEGAL_REPRESENTATIVE
  );
  const [delegateName, setDelegateName] = useState(DEFAULT_EPAA_DELEGATE_NAME);

  // ── PDF generation & preview state ──
  const [generatingPdfType, setGeneratingPdfType] = useState<
    ServiceContractType | 'ALL' | null
  >(null);
  const [customSelectedContractTypes, setCustomSelectedContractTypes] =
    useState<{
      readonly key: string;
      readonly types: readonly ServiceContractType[];
    } | null>(null);
  const [previewState, setPreviewState] = useState<ContractPdfPreviewState>(
    INITIAL_PREVIEW_STATE
  );

  const [tariffSnapshot, setTariffSnapshot] =
    useState<TariffResolutionSnapshot | null>(null);
  const [pdfContext, setPdfContext] =
    useState<ContractPdfContextSnapshot | null>(null);

  const normalizedPropUse = propertyUse?.trim() ?? '';
  const resolutionKey = `${solicitudId}::${normalizedPropUse}`;
  const contextKey = `${solicitudId}::${solicitudNumero}`;

  // Revoke preview blob URL on unmount
  useEffect(() => {
    return () => {
      if (previewState.blobUrl) {
        URL.revokeObjectURL(previewState.blobUrl);
      }
    };
  }, [previewState.blobUrl]);

  // Load solicitud + inspection report context for PDF pre-fill
  useEffect(() => {
    if (!isOpen) return;
    if (pdfContext?.key === contextKey) return;

    let cancelled = false;

    const loadContext = async () => {
      let resolvedSolicitud: RequestDetailByClientResponse | null =
        initialSolicitud ?? null;

      if (!resolvedSolicitud && solicitudId) {
        try {
          resolvedSolicitud =
            await resolvedDeps.getRequestDetailUseCase.execute(solicitudId);
        } catch {
          resolvedSolicitud = null;
        }
      }

      const targetNumber =
        solicitudNumero || resolvedSolicitud?.solicitudNumero || '';
      const inspectionReport = targetNumber
        ? await resolvedDeps.fetchInspectionReport(targetNumber)
        : null;

      if (cancelled) return;

      const defaults = extractContractDocumentDefaults(
        resolvedSolicitud,
        inspectionReport,
        resolvedSolicitud?.analistaNombre ?? null
      );

      setParish(defaults.parish);
      setSector(defaults.sector);
      setStreet(defaults.street);
      setReference(defaults.reference);
      setAccountNumber(defaults.accountNumber);
      setRoadSurfaceNote(defaults.roadSurfaceNote);
      setWaterDiameter(defaults.waterDiameter);
      setSewerDimension(defaults.sewerDimension);
      setLegalRepresentative(defaults.legalRepresentative);
      setDelegateName(defaults.delegateName);

      setPdfContext({
        key: contextKey,
        solicitud: resolvedSolicitud,
        inspectionReport,
        recommendedContractTypes: defaults.recommendedContractTypes
      });
    };

    void loadContext();

    return () => {
      cancelled = true;
    };
  }, [
    contextKey,
    initialSolicitud,
    isOpen,
    pdfContext?.key,
    resolvedDeps,
    solicitudId,
    solicitudNumero
  ]);

  // Resolve tariff from propertyUse
  useEffect(() => {
    if (!isOpen) return;
    if (tariffSnapshot?.key === resolutionKey) return;

    let cancelled = false;

    const resolveTariff = async () => {
      let targetPropertyUse = normalizedPropUse;

      if (!targetPropertyUse && solicitudId) {
        try {
          const solicitudDetail =
            initialSolicitud ??
            (await resolvedDeps.getRequestDetailUseCase.execute(solicitudId));
          targetPropertyUse = solicitudDetail?.usoPredio?.trim() ?? '';
        } catch (error: unknown) {
          console.error(error);
        }
      }

      try {
        const { resolution, categories } =
          await resolvedDeps.resolveTariffUseCase.execute(targetPropertyUse);

        if (cancelled) return;
        setTariffSnapshot({
          key: resolutionKey,
          categories,
          resolvedTariff: resolution.category,
          effectivePropertyUse: targetPropertyUse
        });
      } catch (error: unknown) {
        console.error(error);
        if (!cancelled) {
          setTariffSnapshot({
            key: resolutionKey,
            categories: [],
            resolvedTariff: null,
            effectivePropertyUse: targetPropertyUse
          });
        }
      }
    };

    void resolveTariff();

    return () => {
      cancelled = true;
    };
  }, [
    initialSolicitud,
    isOpen,
    normalizedPropUse,
    resolutionKey,
    resolvedDeps,
    solicitudId,
    tariffSnapshot?.key
  ]);

  const isCurrentSnapshot = tariffSnapshot?.key === resolutionKey;
  const categories = useMemo(
    () => (isCurrentSnapshot ? tariffSnapshot.categories : []),
    [isCurrentSnapshot, tariffSnapshot]
  );
  const resolvedTariff = isCurrentSnapshot
    ? tariffSnapshot.resolvedTariff
    : null;
  const effectivePropertyUse = isCurrentSnapshot
    ? tariffSnapshot.effectivePropertyUse
    : normalizedPropUse;
  const isTariffAutoResolved = resolvedTariff !== null;
  const loadingTariff = Boolean(isOpen && !isCurrentSnapshot);
  const tariffId = resolvedTariff ? String(resolvedTariff.id) : manualTariffId;

  const availableTemplates: readonly ContractTemplateDescriptor[] = useMemo(
    () => resolvedDeps.contractPdfGeneratorPort.listAvailableTemplates(),
    [resolvedDeps]
  );

  const recommendedContractTypes: readonly ServiceContractType[] = useMemo(
    () =>
      pdfContext?.key === contextKey
        ? pdfContext.recommendedContractTypes
        : ['AGUA_POTABLE'],
    [contextKey, pdfContext]
  );

  const selectedContractTypes: readonly ServiceContractType[] = useMemo(() => {
    if (customSelectedContractTypes?.key === contextKey) {
      return customSelectedContractTypes.types;
    }
    return recommendedContractTypes;
  }, [contextKey, customSelectedContractTypes, recommendedContractTypes]);

  const handleToggleContractType = useCallback(
    (contractType: ServiceContractType) => {
      const exists = selectedContractTypes.includes(contractType);
      if (exists && selectedContractTypes.length <= 1) {
        MessageToastCustom(
          'warning',
          'Selección requerida',
          'Debe mantener al menos un contrato PDF seleccionado para generar.'
        );
        return;
      }
      const nextTypes = exists
        ? selectedContractTypes.filter((t) => t !== contractType)
        : [...selectedContractTypes, contractType];
      setCustomSelectedContractTypes({
        key: contextKey,
        types: nextTypes
      });
    },
    [contextKey, selectedContractTypes]
  );

  const selectedTariffName = useMemo(() => {
    if (resolvedTariff) return resolvedTariff.name;
    const matched = categories.find((cat) => String(cat.id) === tariffId);
    return matched?.name ?? effectivePropertyUse;
  }, [categories, effectivePropertyUse, resolvedTariff, tariffId]);

  const setTariffId = useCallback(
    (value: string) => {
      if (isTariffAutoResolved) return;
      setManualTariffId(value);
    },
    [isTariffAutoResolved]
  );

  const buildPdfPayload = useCallback(
    (contractType: ServiceContractType, contractNumberOverride?: string) => {
      const currentSolicitud =
        pdfContext?.key === contextKey
          ? pdfContext.solicitud
          : initialSolicitud;
      const currentReport =
        pdfContext?.key === contextKey ? pdfContext.inspectionReport : null;

      return buildServiceContractDocumentPayload(
        contractType,
        currentSolicitud,
        currentReport,
        solicitudNumero,
        {
          contractNumber: contractNumberOverride ?? contractNumber,
          modality: contractModality,
          materialCost: Number(materialCost) || 0,
          laborCost: Number(laborCost) || 0,
          connectionFee: Number(connectionFee) || 0,
          ivaAmount: Number(ivaAmount) || 0,
          commercializationFee: Number(commercializationFee) || 0,
          tariffName: selectedTariffName,
          accountNumber,
          parish,
          sector,
          street,
          reference,
          roadSurfaceNote,
          waterDiameter,
          sewerDimension,
          familyLoads,
          legalRepresentative,
          delegateName
        }
      );
    },
    [
      accountNumber,
      commercializationFee,
      connectionFee,
      contextKey,
      contractModality,
      contractNumber,
      delegateName,
      familyLoads,
      initialSolicitud,
      ivaAmount,
      laborCost,
      legalRepresentative,
      materialCost,
      parish,
      pdfContext,
      reference,
      roadSurfaceNote,
      sector,
      selectedTariffName,
      sewerDimension,
      solicitudNumero,
      street,
      waterDiameter
    ]
  );

  const handleClosePreview = useCallback(() => {
    setPreviewState((prev) => {
      if (prev.blobUrl) {
        URL.revokeObjectURL(prev.blobUrl);
      }
      return INITIAL_PREVIEW_STATE;
    });
  }, []);

  const handlePreviewContractPdf = useCallback(
    async (contractType: ServiceContractType) => {
      const descriptor = SERVICE_CONTRACT_DESCRIPTORS[contractType];
      setGeneratingPdfType(contractType);
      setPreviewState((prev) => {
        if (prev.blobUrl) {
          URL.revokeObjectURL(prev.blobUrl);
        }
        return {
          isOpen: true,
          contractType,
          blobUrl: null,
          fileName: `${descriptor.filePrefix}.pdf`,
          title: `${descriptor.displayName} (${descriptor.code})`,
          description: `Solicitud ${solicitudNumero} · ${descriptor.shortDescription}`,
          isLoading: true,
          errorMessage: null
        };
      });

      try {
        const payload = buildPdfPayload(contractType);
        const file =
          await resolvedDeps.generateServiceContractPdfUseCase.execute(payload);
        const objectUrl = URL.createObjectURL(file);

        setPreviewState({
          isOpen: true,
          contractType,
          blobUrl: objectUrl,
          fileName: file.name,
          title: `${descriptor.displayName} (${descriptor.code})`,
          description: `Contrato N° ${payload.contractNumber} · Solicitud ${solicitudNumero}`,
          isLoading: false,
          errorMessage: null
        });
      } catch (err: unknown) {
        const msg = getErrorMessage(
          err,
          `No se pudo generar el PDF de ${descriptor.displayName}.`
        );
        setPreviewState((prev) => ({
          ...prev,
          isLoading: false,
          errorMessage: msg
        }));
        MessageToastCustom('error', 'Error al generar PDF', msg);
      } finally {
        setGeneratingPdfType(null);
      }
    },
    [buildPdfPayload, resolvedDeps, solicitudNumero]
  );

  const handleDownloadContractPdf = useCallback(
    async (contractType: ServiceContractType) => {
      const descriptor = SERVICE_CONTRACT_DESCRIPTORS[contractType];
      setGeneratingPdfType(contractType);
      try {
        const payload = buildPdfPayload(contractType);
        const file =
          await resolvedDeps.generateServiceContractPdfUseCase.execute(payload);
        triggerBrowserFileDownload(file);
        MessageToastCustom(
          'success',
          'Contrato PDF Descargado',
          `Se descargó ${file.name} (${descriptor.code}).`
        );
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error al descargar PDF',
          getErrorMessage(
            err,
            `No se pudo descargar el PDF de ${descriptor.displayName}.`
          )
        );
      } finally {
        setGeneratingPdfType(null);
      }
    },
    [buildPdfPayload, resolvedDeps]
  );

  const handleDownloadAllContractsPdf = useCallback(async () => {
    setGeneratingPdfType('ALL');
    try {
      const targets = availableTemplates.filter((template) =>
        selectedContractTypes.includes(template.type)
      );
      const templatesToDownload =
        targets.length > 0 ? targets : availableTemplates;
      for (const template of templatesToDownload) {
        const payload = buildPdfPayload(template.type);
        const file =
          await resolvedDeps.generateServiceContractPdfUseCase.execute(payload);
        triggerBrowserFileDownload(file);
      }
      MessageToastCustom(
        'success',
        'Contratos Descargados',
        templatesToDownload.length === 1
          ? `Se descargó el contrato oficial (${templatesToDownload[0].code}).`
          : 'Se descargaron los contratos oficiales seleccionados.'
      );
    } catch (err: unknown) {
      MessageToastCustom(
        'error',
        'Error al descargar contratos',
        getErrorMessage(err, 'No se pudieron generar los contratos PDF.')
      );
    } finally {
      setGeneratingPdfType(null);
    }
  }, [
    availableTemplates,
    buildPdfPayload,
    resolvedDeps,
    selectedContractTypes
  ]);

  const handleClose = useCallback(() => {
    handleClosePreview();
    setContractNumber('');
    setMaterialCost(String(defaultMaterialCost ?? ''));
    setLaborCost(String(defaultLaborCost ?? ''));
    setConnectionFee('');
    setManualTariffId('');
    setContractModality('INICIAL');
    setIvaAmount('0.00');
    setCommercializationFee('1.00');
    setFamilyLoads('0.00');
    onClose();
  }, [defaultMaterialCost, defaultLaborCost, handleClosePreview, onClose]);

  const total =
    (Number(materialCost) || 0) +
    (Number(laborCost) || 0) +
    (Number(connectionFee) || 0);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!connectionFee || Number(connectionFee) < 0) {
        MessageToastCustom(
          'error',
          'Campo requerido',
          'Ingrese la tarifa de conexión.'
        );
        return;
      }

      const parsedTariffId = tariffId ? Number(tariffId) : undefined;
      const validTariffId =
        parsedTariffId !== undefined &&
        Number.isFinite(parsedTariffId) &&
        parsedTariffId > 0
          ? parsedTariffId
          : undefined;

      setLoading(true);
      try {
        // 1. Generar el contrato en backend con número secuencial automático
        const created = await resolvedDeps.generateContractUseCase.execute({
          solicitudId,
          contractNumber: contractNumber.trim() || undefined,
          materialCost: Number(materialCost) || 0,
          laborCost: Number(laborCost) || 0,
          connectionFee: Number(connectionFee),
          tariffId: validTariffId,
          generatorId
        });

        // 2. Generar los PDFs oficiales seleccionados estampados con el N° oficial asignado
        //    y almacenarlos para que queden listos para firma del cliente y EPAA
        const includeWater = selectedContractTypes.includes('AGUA_POTABLE');
        const includeSewer = selectedContractTypes.includes('CANALIZACION');

        try {
          const [waterPdfFile, sewerPdfFile] = await Promise.all([
            includeWater
              ? resolvedDeps.generateServiceContractPdfUseCase.execute(
                  buildPdfPayload('AGUA_POTABLE', created.contractNumber)
                )
              : Promise.resolve(null),
            includeSewer
              ? resolvedDeps.generateServiceContractPdfUseCase.execute(
                  buildPdfPayload('CANALIZACION', created.contractNumber)
                )
              : Promise.resolve(null)
          ]);

          if (waterPdfFile || sewerPdfFile) {
            await resolvedDeps.attachGeneratedContractDocumentsUseCase.execute({
              contractId: created.contractId,
              solicitudId,
              userId: generatorId,
              waterContractFile: waterPdfFile,
              sewerContractFile: sewerPdfFile
            });
          }
        } catch (pdfUploadErr: unknown) {
          console.error(
            'Error adjuntando los PDFs generados del contrato:',
            pdfUploadErr
          );
          MessageToastCustom(
            'warning',
            `Contrato ${created.contractNumber} creado`,
            'El contrato se registró, pero ocurrió un error al guardar los PDFs automáticos. Puede descargarlos manualmente.'
          );
        }

        MessageToastCustom(
          'success',
          `Contrato ${created.contractNumber} Generado`,
          selectedContractTypes.length === 1
            ? 'Se asignó el número oficial y el contrato PDF seleccionado quedó listo para firmas.'
            : 'Se asignó el número oficial y los 2 contratos PDF quedaron listos para firma del cliente y EPAA.'
        );
        onSuccess();
        handleClose();
      } catch (err: unknown) {
        MessageToastCustom(
          'error',
          'Error',
          getErrorMessage(err, 'No se pudo generar el contrato.')
        );
      } finally {
        setLoading(false);
      }
    },
    [
      buildPdfPayload,
      connectionFee,
      contractNumber,
      generatorId,
      handleClose,
      laborCost,
      materialCost,
      onSuccess,
      resolvedDeps,
      selectedContractTypes,
      solicitudId,
      tariffId
    ]
  );

  return {
    state: {
      contractNumber,
      materialCost,
      laborCost,
      connectionFee,
      tariffId,
      resolvedTariff,
      categories,
      effectivePropertyUse,
      isTariffAutoResolved,
      loadingTariff,
      total,
      loading,
      // PDF fields & templates
      contractModality,
      ivaAmount,
      commercializationFee,
      parish,
      sector,
      street,
      reference,
      accountNumber,
      roadSurfaceNote,
      waterDiameter,
      sewerDimension,
      familyLoads,
      legalRepresentative,
      delegateName,
      availableTemplates,
      recommendedContractTypes,
      selectedContractTypes,
      generatingPdfType,
      previewState
    },
    setters: {
      setContractNumber,
      setMaterialCost,
      setLaborCost,
      setConnectionFee,
      setTariffId,
      setContractModality,
      setIvaAmount,
      setCommercializationFee,
      setParish,
      setSector,
      setStreet,
      setReference,
      setAccountNumber,
      setRoadSurfaceNote,
      setWaterDiameter,
      setSewerDimension,
      setFamilyLoads,
      setLegalRepresentative,
      setDelegateName
    },
    handlers: {
      handleSubmit,
      handleClose,
      handleToggleContractType,
      handlePreviewContractPdf,
      handleDownloadContractPdf,
      handleDownloadAllContractsPdf,
      handleClosePreview
    }
  };
};
