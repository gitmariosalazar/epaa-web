export interface ReadingHistory {
  readingId: number;
  connectionId: string;
  cardId: string;
  clientName: string;
  meterNumber: string;
  readingYear: number;
  readingMonth: string;
  readingDate: Date;
  readingTime: string;
  previousReading: number;
  currentReading: number;
  consumption: number;
  observation: string;
  readingValue: number;
  locationReading?: { lat: number; lng: number } | null;
}
