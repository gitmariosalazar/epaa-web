import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, FileText } from 'lucide-react';
import { useRedFacilito } from './useRedFacilito';
import { dateService } from '@/shared/infrastructure/services/EcuadorDateService';
import type { TabItem } from '@/shared/presentation/components/Tabs';
import type { ExportColumn } from '@/modules/dashboard/presentation/components/reports/ReportPreviewModal';
import { useTablePdfExport } from '@/shared/presentation/hooks/useTablePdfExport';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import type {
  FacilitoDailyCollectionDetail,
  FacilitoDailyGroupedReport
} from '../../../domain/models/RedFacilito';

export type RedFacilitoTab = 'dashboard' | 'detail';

export interface RedFacilitoSortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

function getComparableValue<T extends object>(
  item: T,
  key: string
): string | number {
  const value = (item as Record<string, unknown>)[key];
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return value.toLowerCase();
  if (value === null || value === undefined) return '';
  return String(value).toLowerCase();
}

function applySortConfig<T extends object>(
  data: T[],
  sortConfig: RedFacilitoSortConfig | null
): T[] {
  if (!sortConfig) return data;
  return [...data].sort((a, b) => {
    const valA = getComparableValue(a, sortConfig.key);
    const valB = getComparableValue(b, sortConfig.key);
    if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
    if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });
}

export const useRedFacilitoViewModel = () => {
  const { t } = useTranslation();
  const {
    groupedReport,
    collectionDetail,
    isLoading,
    error,
    fetchGroupedReport,
    fetchCollectionDetail
  } = useRedFacilito();

  const [activeTab, setActiveTab] = useState<RedFacilitoTab>('dashboard');
  const [date, setDate] = useState<string>(() =>
    dateService.getCurrentDateString()
  );

  // Track which date was last fetched per tab using refs (avoids cascading setState in effects)
  const lastFetchedGroupedDateRef = useRef<string | null>(null);
  const lastFetchedDetailDateRef = useRef<string | null>(null);

  // Local filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTitleCode, setSelectedTitleCode] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [selectedValidation, setSelectedValidation] = useState('');
  const [sortConfig, setSortConfig] = useState<RedFacilitoSortConfig | null>(
    null
  );

  const tabs: TabItem<RedFacilitoTab>[] = useMemo(
    () => [
      {
        id: 'dashboard',
        label: 'Dashboard Diario',
        icon: React.createElement(LayoutDashboard, { size: 16 })
      },
      {
        id: 'detail',
        label: 'Detalle de Facturas',
        icon: React.createElement(FileText, { size: 16 })
      }
    ],
    []
  );

  const handleTabChange = useCallback((nextTab: RedFacilitoTab) => {
    setActiveTab(nextTab);
    setSearchQuery('');
    setSelectedTitleCode('');
    setSelectedPaymentMethod('');
    setSelectedValidation('');
    setSortConfig(null);
  }, []);

  const handleFetch = useCallback(() => {
    if (!date) return;
    if (activeTab === 'dashboard') {
      lastFetchedGroupedDateRef.current = date;
      void fetchGroupedReport(date);
    } else {
      lastFetchedDetailDateRef.current = date;
      void fetchCollectionDetail(date);
    }
  }, [activeTab, date, fetchGroupedReport, fetchCollectionDetail]);

  useEffect(() => {
    if (!date) return;
    if (activeTab === 'dashboard' && lastFetchedGroupedDateRef.current !== date) {
      lastFetchedGroupedDateRef.current = date;
      void fetchGroupedReport(date);
    } else if (
      activeTab === 'detail' &&
      lastFetchedDetailDateRef.current !== date
    ) {
      lastFetchedDetailDateRef.current = date;
      void fetchCollectionDetail(date);
    }
  }, [activeTab, date, fetchGroupedReport, fetchCollectionDetail]);

  const handleSort = useCallback((key: string, direction: 'asc' | 'desc') => {
    setSortConfig({ key, direction });
  }, []);

  const titleCodeList = useMemo<string[]>(() => {
    const source =
      activeTab === 'dashboard'
        ? groupedReport.map((r) => r.titleCode)
        : collectionDetail.map((r) => r.titleCode ?? '');
    return Array.from(new Set(source.filter(Boolean))).sort();
  }, [activeTab, groupedReport, collectionDetail]);

  const paymentMethodList = useMemo<string[]>(() => {
    const source =
      activeTab === 'dashboard'
        ? groupedReport.map((r) => r.paymentMethod)
        : collectionDetail.map((r) => r.paymentMethod ?? '');
    return Array.from(new Set(source.filter(Boolean))).sort();
  }, [activeTab, groupedReport, collectionDetail]);

  const filteredGrouped = useMemo<FacilitoDailyGroupedReport[]>(() => {
    let result = groupedReport;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((item) =>
        [
          item.date,
          item.collector,
          item.titleCode,
          item.paymentMethod,
          item.status,
          item.validate
        ].some((field) => field?.toLowerCase().includes(q))
      );
    }
    if (selectedTitleCode) {
      result = result.filter((item) => item.titleCode === selectedTitleCode);
    }
    if (selectedPaymentMethod) {
      result = result.filter(
        (item) => item.paymentMethod === selectedPaymentMethod
      );
    }
    if (selectedValidation) {
      result = result.filter((item) => item.validate === selectedValidation);
    }
    return applySortConfig(result, sortConfig);
  }, [
    groupedReport,
    searchQuery,
    selectedTitleCode,
    selectedPaymentMethod,
    selectedValidation,
    sortConfig
  ]);

  const filteredDetail = useMemo<FacilitoDailyCollectionDetail[]>(() => {
    let result = collectionDetail;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((item) =>
        [
          String(item.incomeCode),
          String(item.clientId ?? ''),
          item.clientName ?? '',
          item.cadastralKey ?? '',
          String(item.titleNumber ?? ''),
          item.titleCode ?? '',
          item.paymentMethod ?? '',
          item.paymentDatetime,
          item.validate
        ].some((field) => field.toLowerCase().includes(q))
      );
    }
    if (selectedTitleCode) {
      result = result.filter((item) => item.titleCode === selectedTitleCode);
    }
    if (selectedPaymentMethod) {
      result = result.filter(
        (item) => item.paymentMethod === selectedPaymentMethod
      );
    }
    if (selectedValidation) {
      result = result.filter((item) => item.validate === selectedValidation);
    }
    return applySortConfig(result, sortConfig);
  }, [
    collectionDetail,
    searchQuery,
    selectedTitleCode,
    selectedPaymentMethod,
    selectedValidation,
    sortConfig
  ]);

  // PDF Export for Detail Table (Dashboard manages its own PDF export for grouped summary)
  const detailExportColumns: ExportColumn[] = useMemo(
    () => [
      { id: 'paymentDatetime', label: 'Fecha / Hora Pago', isDefault: true },
      { id: 'incomeCode', label: 'Cod. Ingreso', isDefault: true },
      { id: 'clientId', label: 'Cédula / RUC', isDefault: true },
      { id: 'clientName', label: 'Cliente', isDefault: true },
      { id: 'cadastralKey', label: 'Clave Catastral', isDefault: true },
      { id: 'titleCode', label: 'Título', isDefault: true },
      { id: 'titleNumber', label: 'N° Título', isDefault: true },
      { id: 'paymentMethod', label: 'Forma Pago', isDefault: false },
      { id: 'titleValue', label: 'Valor EPAA', isDefault: true },
      { id: 'surchargeValue', label: 'Recargo', isDefault: true },
      { id: 'interestValue', label: 'Intereses', isDefault: true },
      { id: 'trashRateValue', label: 'Tasa Basura', isDefault: true },
      { id: 'discountTrashRateValue', label: 'Desc. TB', isDefault: false },
      { id: 'detailValue', label: 'Detalle Valor', isDefault: false },
      { id: 'totalValue', label: 'Total', isDefault: true },
      { id: 'validate', label: 'Validación', isDefault: false },
      { id: 'difference', label: 'Diferencia', isDefault: false }
    ],
    []
  );

  const detailTotalRows = useMemo(
    () => [
      {
        label: 'TOTAL FACTURAS',
        value: filteredDetail.length,
        highlight: true,
        columnId: 'incomeCode'
      },
      {
        label: 'TOTAL VALOR EPAA',
        value: CurrencyFormatter.format(
          filteredDetail.reduce((sum, r) => sum + Number(r.titleValue || 0), 0)
        ),
        columnId: 'titleValue'
      },
      {
        label: 'TOTAL RECARGO',
        value: CurrencyFormatter.format(
          filteredDetail.reduce(
            (sum, r) => sum + Number(r.surchargeValue || 0),
            0
          )
        ),
        columnId: 'surchargeValue'
      },
      {
        label: 'TOTAL INTERESES',
        value: CurrencyFormatter.format(
          filteredDetail.reduce(
            (sum, r) => sum + Number(r.interestValue || 0),
            0
          )
        ),
        columnId: 'interestValue'
      },
      {
        label: 'TOTAL TASA BASURA',
        value: CurrencyFormatter.format(
          filteredDetail.reduce(
            (sum, r) => sum + Number(r.trashRateValue || 0),
            0
          )
        ),
        columnId: 'trashRateValue'
      },
      {
        label: 'TOTAL RECAUDADO',
        value: CurrencyFormatter.format(
          filteredDetail.reduce((sum, r) => sum + Number(r.totalValue || 0), 0)
        ),
        highlight: true,
        columnId: 'totalValue'
      }
    ],
    [filteredDetail]
  );

  const {
    setShowPdfPreview: setShowDetailPdfPreview,
    PdfPreviewModal: DetailPdfPreviewModal
  } = useTablePdfExport<FacilitoDailyCollectionDetail>({
    data: filteredDetail,
    availableColumns: detailExportColumns,
    reportTitle: 'RED FACILITO - DETALLE DIARIO DE RECAUDACIÓN',
    reportDescription: `Corte de caja 16:00 a 16:00 para la fecha ${date}`,
    labelsHorizontal: {
      'Fecha de Cierre': date,
      'Corte de Caja': '16:00 día anterior a 15:59:59',
      'Fecha de Exportación': `${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`
    },
    totalRows: detailTotalRows,
    mapRowData: (item, selectedCols) => {
      const rowMap: Record<string, string> = {
        paymentDatetime: item.paymentDatetime || '-',
        incomeCode: String(item.incomeCode),
        clientId: String(item.clientId ?? '-'),
        clientName: item.clientName ?? '-',
        cadastralKey: item.cadastralKey ?? '-',
        titleCode: item.titleCode ?? '-',
        titleNumber: String(item.titleNumber ?? '-'),
        paymentMethod: item.paymentMethod ?? '-',
        titleValue: CurrencyFormatter.format(item.titleValue),
        surchargeValue: CurrencyFormatter.format(item.surchargeValue),
        interestValue: CurrencyFormatter.format(item.interestValue),
        trashRateValue: CurrencyFormatter.format(item.trashRateValue),
        discountTrashRateValue: CurrencyFormatter.format(
          item.discountTrashRateValue
        ),
        detailValue: CurrencyFormatter.format(item.detailValue),
        totalValue: CurrencyFormatter.format(item.totalValue),
        validate: item.validate,
        difference: CurrencyFormatter.format(item.difference)
      };
      return selectedCols.map((col) => rowMap[col.id] ?? '-');
    }
  });

  return {
    t,
    tabs,
    activeTab,
    setActiveTab: handleTabChange,
    date,
    setDate,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    selectedTitleCode,
    setSelectedTitleCode,
    titleCodeList,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
    paymentMethodList,
    selectedValidation,
    setSelectedValidation,
    sortConfig,
    filteredGrouped,
    filteredDetail,
    handleFetch,
    handleSort,
    setShowDetailPdfPreview,
    DetailPdfPreviewModal
  };
};
