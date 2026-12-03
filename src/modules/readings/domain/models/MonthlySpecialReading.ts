import type { PhotoInputDto } from '../dto/request/UpdateSpecialReadingRequest';
import type { ReadingHistory } from './ReadingHistory';
import type { ReadingInfo } from './ReadingInfoResponse';

/**
 * Domain models for Monthly Special Reading Update.
 * Pure TypeScript contracts with zero React or Infrastructure dependencies (Clean Architecture).
 */

export interface MonthlySpecialReadingQuery {
  cadastralKey: string;
  yearAndMonth: string; // Format: "YYYY-MM"
}

export interface MonthlySpecialReadingFormState {
  currentReadingId: number | null;
  previousReading: number | '';
  currentReading: number | '';
  tipoAjusteId: number | '';
  justificacion: string;
  photos: PhotoInputDto[];
}

export interface MonthlyReadingValidationResult {
  isValid: boolean;
  errorTitle?: string;
  errorMessage?: string;
}

export interface MonthlyReadingFetchResult {
  readingInfo: ReadingInfo[];
  readingHistory: ReadingHistory[];
  foundForSelectedMonth: boolean;
  errorMessage: string | null;
  statusCode?: number;
}
