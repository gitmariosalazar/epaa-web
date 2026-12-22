import { Camera, Droplets, History, MapPin, MessageSquareText } from 'lucide-react';
import type { Column } from '@/shared/presentation/components/Table/DataList';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import { CreatedAtCell } from '@/shared/presentation/components/Timeline';
import { getNoveltyColor } from '@/shared/presentation/utils/colors/novelties.colors';
import { CurrencyFormatter } from '@/shared/utils/formatters/CurrencyFormatter';
import { NumberFormatter } from '@/shared/utils/formatters/NumberFormatter';
import {
  buildCurrentYearMonthRange,
  buildDefaultMonthRange,
  type ConnectionReadingDetail
} from '../../domain/models/ConnectionReadingDetailHistory';

/**
 * Pure presentation config, range presets, error mapper, and `DataList` column
 * definitions for the Connection Reading Detail History view.
 *
 * SOLID:
 * - SRP: Centralizes UI formatting, presets, and DataList column descriptors.
 * - OCP: New columns or range presets are added declaratively here.
 */

export const DETAIL_HISTORY_PAGE_SIZE = 12;

export interface MonthRangePreset {
  id: string;
  label: string;
  description: string;
  resolve: () => { fromMonth: string; toMonth: string };
}

export const MONTH_RANGE_PRESETS: readonly MonthRangePreset[] = [
  {
    id: '3m',
    label: '3 meses',
    description: 'Últimos 3 meses',
    resolve: () => buildDefaultMonthRange(2)
  },
  {
    id: '6m',
    label: '6 meses',
    description: 'Últimos 6 meses',
    resolve: () => buildDefaultMonthRange(5)
  },
  {
    id: '12m',
    label: '12 meses',
    description: 'Último año móvil',
    resolve: () => buildDefaultMonthRange(11)
  },
  {
    id: 'ytd',
    label: 'Año actual',
    description: 'Desde enero hasta el mes actual',
    resolve: () => buildCurrentYearMonthRange()
  }
];

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function formatMonthTitle(monthName: string, year: number): string {
  const clean = monthName.trim();
  if (!clean) return String(year);
  const capitalized =
    clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  return `${capitalized} ${year}`;
}

export function extractReadingHistoryErrorMessage(error: unknown): {
  message: string;
  isNotFound: boolean;
} {
  const maybeAxios = error as {
    response?: {
      status?: number;
      data?: {
        status_code?: number;
        statusCode?: number;
        message?: string | string[];
      };
    };
    message?: string;
  };

  const status =
    maybeAxios?.response?.status ??
    maybeAxios?.response?.data?.status_code ??
    maybeAxios?.response?.data?.statusCode;

  const rawMsg = maybeAxios?.response?.data?.message;
  const serverMessage = Array.isArray(rawMsg)
    ? rawMsg.join('. ')
    : typeof rawMsg === 'string'
      ? rawMsg
      : '';

  if (status === 404 || serverMessage.toLowerCase().includes('no reading details found')) {
    return {
      isNotFound: true,
      message:
        'No se encontraron lecturas registradas para la clave catastral y el rango de meses consultado.'
    };
  }

  if (serverMessage) {
    return { isNotFound: false, message: serverMessage };
  }

  if (error instanceof Error && error.message) {
    return { isNotFound: false, message: error.message };
  }

  return {
    isNotFound: false,
    message: 'No se pudo consultar el historial detallado de lecturas.'
  };
}

export function createConnectionReadingDetailColumns(): Column<ConnectionReadingDetail>[] {
  return [
    {
      id: 'readingMonth',
      header: 'Periodo',
      accessor: (item) =>
        `${formatMonthTitle(item.readingMonthName, item.readingYear)} (${item.readingMonth})`,
      sortable: true,
      sortKey: 'readingMonth',
      filterValueGetter: (item) =>
        `${item.readingMonth} ${item.readingMonthName} ${item.readingYear} ${item.readingCode ?? ''}`.trim()
    },
    {
      id: 'readingDate',
      header: 'Fecha de Toma',
      accessor: (item) => (
        <CreatedAtCell
          date={item.readingDate}
          createdBy={item.createdBy?.fullName}
          prefixLabel="Lectura tomada"
          showSubtext={false}
        />
      ),
      sortable: true,
      sortKey: 'readingDate',
      filterValueGetter: (item) =>
        `${item.readingDate} ${item.readingTime ?? ''} ${item.createdBy?.fullName ?? ''}`.trim()
    },
    {
      id: 'consumption',
      header: 'Lecturas / Consumo',
      accessor: (item) => (
        <ColorChip
          label={`${NumberFormatter.format(item.consumption)} m³`}
          color={getNoveltyColor(item.observation ?? 'NORMAL')}
          variant="soft"
          size="xs"
          icon={<Droplets size={12} />}
        />
      ),
      sortable: true,
      sortKey: 'consumption',
      isNumeric: true,
      filterValueGetter: (item) =>
        `${item.previousReading} ${item.currentReading} ${item.consumption}`
    },
    {
      id: 'readingValue',
      header: 'Valor',
      accessor: (item) => CurrencyFormatter.format(item.readingValue),
      sortable: true,
      sortKey: 'readingValue',
      isNumeric: true,
      filterValueGetter: (item) => String(item.readingValue)
    },
    {
      id: 'observation',
      header: 'Novedad',
      accessor: (item) => {
        const label = item.observation?.trim() || 'NORMAL';
        return (
          <ColorChip
            label={label}
            color={getNoveltyColor(label)}
            variant="soft"
            size="xs"
          />
        );
      },
      sortable: true,
      sortKey: 'observation',
      filterValueGetter: (item) => item.observation ?? 'NORMAL'
    },
    {
      id: 'evidence',
      header: 'Evidencia & Trazabilidad',
      accessor: (item) => (
        <span style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
          <Camera size={12} /> {item.photos.length}
          <MessageSquareText size={12} /> {item.observations.length}
          <History size={12} /> {item.updatedBy.length}
          {item.locationReading && <MapPin size={12} />}
        </span>
      ),
      sortable: true,
      sortKey: 'photos',
      filterValueGetter: (item) =>
        [
          item.photos.length > 0 ? 'con fotos' : 'sin fotos',
          item.observations.length > 0 ? 'con observaciones' : '',
          item.updatedBy.length > 0 ? 'actualizada' : '',
          item.locationReading ? 'geolocalizada gps' : ''
        ]
          .filter(Boolean)
          .join(' ')
    }
  ];
}
