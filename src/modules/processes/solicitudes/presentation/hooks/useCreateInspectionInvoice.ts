import { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageToastCustom } from '@/shared/presentation/components/toast/CustomMessageToast';
import { CreateInspectionInvoiceUseCase } from '../../application/usecases/CreateInspectionInvoiceUseCase';
import { GetInspectionBillingCatalogsUseCase } from '../../application/usecases/GetInspectionBillingCatalogsUseCase';
import type {
  BillingConceptOption,
  CreatedInspectionInvoiceResult,
  InspectionBillingCatalogs,
  InspectionInvoiceClientSnapshot,
  InspectionInvoiceDraftLine,
  InspectionInvoiceTotals
} from '../../domain/models/InspectionInvoicePreview';
import type { RequestDetailByClientResponse } from '../../domain/models/Solicitud';
import { InspectionInvoiceCalculator } from '../../domain/services/InspectionInvoiceCalculator';
import { BillingCatalogRepositoryImpl } from '../../infrastructure/repositories/BillingCatalogRepositoryImpl';
import { SolicitudRepositoryImpl } from '../../infrastructure/repositories/SolicitudRepositoryImpl';

interface UseCreateInspectionInvoiceParams {
  readonly isOpen: boolean;
  readonly solicitudId: string;
  readonly solicitudNumero: string;
  readonly collectorId?: string;
  readonly onSuccess: () => void;
}

export interface UseCreateInspectionInvoiceResult {
  readonly catalogs: InspectionBillingCatalogs;
  readonly clientSnapshot: InspectionInvoiceClientSnapshot | null;
  readonly isLoadingMetadata: boolean;
  readonly lines: readonly InspectionInvoiceDraftLine[];
  readonly totals: InspectionInvoiceTotals;
  readonly expirationDate: string;
  readonly description: string;
  readonly isSaving: boolean;
  readonly issuedResult: CreatedInspectionInvoiceResult | null;
  readonly estimatedSeriesLabel: string;
  readonly canSubmit: boolean;
  readonly setExpirationDate: (value: string) => void;
  readonly setDescription: (value: string) => void;
  readonly addLine: () => void;
  readonly removeLine: (lineId: string) => void;
  readonly updateLine: (
    lineId: string,
    patch: Partial<Omit<InspectionInvoiceDraftLine, 'id'>>
  ) => void;
  readonly applyConceptToLine: (lineId: string, conceptId: number) => void;
  readonly submitInvoice: () => Promise<void>;
}

const DEFAULT_INSPECTION_AMOUNT = 25.0;
const DEFAULT_DUE_DAYS_OFFSET = 15;

function buildDefaultExpirationDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + DEFAULT_DUE_DAYS_OFFSET);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createLineId(): string {
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildInitialLine(
  concept: BillingConceptOption | undefined,
  defaultTaxCode: string
): InspectionInvoiceDraftLine {
  return {
    id: createLineId(),
    billingConceptId: concept?.conceptId,
    mainCode: concept?.code ?? 'TASA_INSPECCION',
    description: concept?.name ?? 'Inspección técnica — Nueva acometida',
    unitOfMeasure: concept?.defaultUnitOfMeasure ?? 'SERVICIO',
    quantity: 1,
    unitPrice: DEFAULT_INSPECTION_AMOUNT,
    discount: 0,
    sriTaxCode: defaultTaxCode
  };
}

function extractClientSnapshot(
  detail: RequestDetailByClientResponse | null
): InspectionInvoiceClientSnapshot | null {
  if (!detail) {
    return null;
  }

  const companyName =
    detail.company?.businessName?.trim() ||
    detail.company?.commercialName?.trim();
  const personName = detail.person
    ? `${detail.person.firstName ?? ''} ${detail.person.lastName ?? ''}`.trim()
    : '';
  const displayName = companyName || personName || detail.clienteId;

  const email =
    detail.company?.emails?.[0]?.correo ??
    detail.person?.emails?.[0]?.correo ??
    null;
  const phone =
    detail.company?.phones?.[0]?.numero ??
    detail.person?.phones?.[0]?.numero ??
    null;

  return {
    identification: detail.company?.ruc || detail.clienteId,
    displayName,
    address:
      detail.direccion ||
      detail.company?.address ||
      detail.person?.address ||
      'Sin dirección registrada',
    cadastralKey: detail.claveCatastral || null,
    connectionType: detail.tipoAcometida || 'AGUA_POTABLE',
    propertyUse: detail.usoPredio || 'RESIDENCIAL',
    email,
    phone
  };
}

export function useCreateInspectionInvoice({
  isOpen,
  solicitudId,
  solicitudNumero,
  collectorId,
  onSuccess
}: UseCreateInspectionInvoiceParams): UseCreateInspectionInvoiceResult {
  const solicitudRepository = useMemo(() => new SolicitudRepositoryImpl(), []);
  const billingCatalogRepository = useMemo(
    () => new BillingCatalogRepositoryImpl(),
    []
  );

  const createUseCase = useMemo(
    () => new CreateInspectionInvoiceUseCase(solicitudRepository),
    [solicitudRepository]
  );
  const catalogsUseCase = useMemo(
    () => new GetInspectionBillingCatalogsUseCase(billingCatalogRepository),
    [billingCatalogRepository]
  );

  const [catalogs, setCatalogs] = useState<InspectionBillingCatalogs>({
    taxes: [],
    concepts: [],
    emissionPoints: []
  });
  const [clientSnapshot, setClientSnapshot] =
    useState<InspectionInvoiceClientSnapshot | null>(null);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const [lines, setLines] = useState<InspectionInvoiceDraftLine[]>([]);
  const [expirationDate, setExpirationDate] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [issuedResult, setIssuedResult] =
    useState<CreatedInspectionInvoiceResult | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let cancelled = false;

    const initialize = async (): Promise<void> => {
      setIsLoadingMetadata(true);
      setIssuedResult(null);
      setExpirationDate(buildDefaultExpirationDate());
      setDescription(
        `Inspección técnica de factibilidad — Solicitud ${solicitudNumero}`
      );

      const [loadedCatalogs, requestDetail] = await Promise.all([
        catalogsUseCase.execute(),
        solicitudRepository
          .getRequestDetailByRequestIdOrNumber(solicitudId)
          .catch(() => null)
      ]);

      if (cancelled) {
        return;
      }

      setCatalogs(loadedCatalogs);
      setClientSnapshot(extractClientSnapshot(requestDetail));

      const preferredConcept =
        loadedCatalogs.concepts.find(
          (concept) => concept.category === 'INSPECCION'
        ) ?? loadedCatalogs.concepts[0];

      const matchedTax = preferredConcept?.sriTaxId
        ? loadedCatalogs.taxes.find(
            (tax) => tax.sriTaxId === preferredConcept.sriTaxId
          )
        : loadedCatalogs.taxes.find((tax) => tax.code === 'IVA_0');

      setLines([
        buildInitialLine(preferredConcept, matchedTax?.code ?? 'IVA_0')
      ]);
      setIsLoadingMetadata(false);
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    solicitudId,
    solicitudNumero,
    catalogsUseCase,
    solicitudRepository
  ]);

  const totals = useMemo(
    () => InspectionInvoiceCalculator.calculate(lines, catalogs.taxes),
    [lines, catalogs.taxes]
  );

  const estimatedSeriesLabel = useMemo(() => {
    const primaryPoint = catalogs.emissionPoints[0];
    if (!primaryPoint) {
      return '001-001 (Secuencial automático SRI)';
    }
    const nextSeq = String(primaryPoint.currentSequential + 1).padStart(9, '0');
    return `${primaryPoint.establishment}-${primaryPoint.emissionPoint} · Próx. aprox. ${nextSeq}`;
  }, [catalogs.emissionPoints]);

  const addLine = useCallback(() => {
    const fallbackConcept = catalogs.concepts[0];
    const defaultTax =
      catalogs.taxes.find((tax) => tax.code === 'IVA_0')?.code ??
      catalogs.taxes[0]?.code ??
      'IVA_0';

    setLines((prev) => [
      ...prev,
      {
        id: createLineId(),
        billingConceptId: fallbackConcept?.conceptId,
        mainCode: fallbackConcept?.code ?? 'SERV-INSP',
        description: fallbackConcept?.name ?? 'Servicio técnico adicional',
        unitOfMeasure: fallbackConcept?.defaultUnitOfMeasure ?? 'SERVICIO',
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        sriTaxCode: defaultTax
      }
    ]);
  }, [catalogs.concepts, catalogs.taxes]);

  const removeLine = useCallback((lineId: string) => {
    setLines((prev) => {
      if (prev.length <= 1) {
        return prev;
      }
      return prev.filter((item) => item.id !== lineId);
    });
  }, []);

  const updateLine = useCallback(
    (
      lineId: string,
      patch: Partial<Omit<InspectionInvoiceDraftLine, 'id'>>
    ) => {
      setLines((prev) =>
        prev.map((item) => (item.id === lineId ? { ...item, ...patch } : item))
      );
    },
    []
  );

  const applyConceptToLine = useCallback(
    (lineId: string, conceptId: number) => {
      const concept = catalogs.concepts.find(
        (item) => item.conceptId === conceptId
      );
      if (!concept) {
        return;
      }
      const linkedTax = concept.sriTaxId
        ? catalogs.taxes.find((tax) => tax.sriTaxId === concept.sriTaxId)
        : undefined;

      setLines((prev) =>
        prev.map((item) =>
          item.id === lineId
            ? {
                ...item,
                billingConceptId: concept.conceptId,
                mainCode: concept.code,
                description: concept.name,
                unitOfMeasure: concept.defaultUnitOfMeasure,
                sriTaxCode: linkedTax?.code ?? item.sriTaxCode
              }
            : item
        )
      );
    },
    [catalogs.concepts, catalogs.taxes]
  );

  const canSubmit = useMemo(() => {
    if (isSaving || isLoadingMetadata || issuedResult !== null) {
      return false;
    }
    if (!expirationDate || lines.length === 0 || totals.grandTotal <= 0) {
      return false;
    }
    return lines.every(
      (line) =>
        line.description.trim().length > 0 &&
        line.quantity > 0 &&
        line.unitPrice >= 0
    );
  }, [
    isSaving,
    isLoadingMetadata,
    issuedResult,
    expirationDate,
    lines,
    totals.grandTotal
  ]);

  const submitInvoice = useCallback(async (): Promise<void> => {
    if (!expirationDate) {
      MessageToastCustom(
        'error',
        'Error',
        'La fecha de vencimiento es requerida.'
      );
      return;
    }

    if (totals.grandTotal <= 0) {
      MessageToastCustom(
        'error',
        'Error',
        'El total de la factura debe ser mayor a $0.00.'
      );
      return;
    }

    setIsSaving(true);
    try {
      const dateObj = new Date(expirationDate);
      dateObj.setHours(23, 59, 59, 999);

      const primaryTaxCode = lines[0]?.sriTaxCode ?? 'IVA_0';

      const created = await createUseCase.execute({
        requestId: solicitudId,
        conceptId: 1, // Inspección técnica — acometidas.catalogo_concepto_factura
        amount: totals.grandTotal,
        expirationDate: dateObj.toISOString(),
        collectorId,
        description: description.trim() || undefined,
        sriTaxCode: primaryTaxCode,
        lineItems: lines.map((line) => ({
          billingConceptId: line.billingConceptId,
          mainCode: line.mainCode.trim() || 'TASA_INSPECCION',
          auxiliaryCode: solicitudNumero,
          description: line.description.trim(),
          unitOfMeasure: line.unitOfMeasure || 'SERVICIO',
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          discount: line.discount,
          sriTaxCode: line.sriTaxCode
        }))
      });

      const officialNumber =
        created.billingInvoice?.invoiceNumber || created.invoiceNumber;

      setIssuedResult(created);
      MessageToastCustom(
        'success',
        'Factura Emitida',
        `Se generó la factura N° ${officialNumber} por $${totals.grandTotal.toFixed(2)}.`
      );
      onSuccess();
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'No se pudo generar la factura de inspección.';
      MessageToastCustom('error', 'Error al Facturar', errorMessage);
    } finally {
      setIsSaving(false);
    }
  }, [
    expirationDate,
    totals.grandTotal,
    lines,
    createUseCase,
    solicitudId,
    collectorId,
    description,
    solicitudNumero,
    onSuccess
  ]);

  return {
    catalogs,
    clientSnapshot,
    isLoadingMetadata,
    lines,
    totals,
    expirationDate,
    description,
    isSaving,
    issuedResult,
    estimatedSeriesLabel,
    canSubmit,
    setExpirationDate,
    setDescription,
    addLine,
    removeLine,
    updateLine,
    applyConceptToLine,
    submitInvoice
  };
}
