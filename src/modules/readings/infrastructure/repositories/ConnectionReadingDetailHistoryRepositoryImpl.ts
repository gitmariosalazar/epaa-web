import { apiClient } from '@/shared/infrastructure/api/client/ApiClient';
import type { HttpClientInterface } from '@/shared/infrastructure/api/interfaces/HttpClientInterface';
import type { ApiResponse } from '@/shared/infrastructure/api/response/ApiResponse';
import type {
  ConnectionReadingDetail,
  ConnectionReadingDetailHistoryQuery,
  ReadingLocation,
  ReadingObservation,
  ReadingPhoto,
  ReadingUpdater,
  ReadingUser
} from '../../domain/models/ConnectionReadingDetailHistory';
import type { ConnectionReadingDetailHistoryRepository } from '../../domain/repositories/ConnectionReadingDetailHistoryRepository';

/**
 * Infrastructure HTTP Adapter (SRP + DIP)
 *
 * Calls `GET /Readings/get-connection-reading-detail-history` on the client gateway
 * and defensively maps the response into strict Domain entities.
 */
export class ConnectionReadingDetailHistoryRepositoryImpl
  implements ConnectionReadingDetailHistoryRepository
{
  private readonly client: HttpClientInterface;
  private readonly endpoint =
    '/Readings/get-connection-reading-detail-history';

  constructor(client: HttpClientInterface = apiClient) {
    this.client = client;
  }

  async getConnectionReadingDetailHistory(
    query: ConnectionReadingDetailHistoryQuery
  ): Promise<ConnectionReadingDetail[]> {
    const response = await this.client.get<
      ApiResponse<ConnectionReadingDetail[]>
    >(this.endpoint, {
      params: {
        cadastralKey: query.cadastralKey,
        fromMonth: query.fromMonth,
        toMonth: query.toMonth
      }
    });

    const rawItems = response.data?.data;
    if (!Array.isArray(rawItems)) return [];

    return rawItems.map((item) => this.mapToDomain(item));
  }

  private mapToDomain(raw: ConnectionReadingDetail): ConnectionReadingDetail {
    const locationReading: ReadingLocation | null =
      raw.locationReading &&
      typeof raw.locationReading.lat === 'number' &&
      typeof raw.locationReading.lng === 'number'
        ? {
            lat: Number(raw.locationReading.lat),
            lng: Number(raw.locationReading.lng)
          }
        : null;

    const createdBy: ReadingUser | null = raw.createdBy
      ? {
          userId: String(raw.createdBy.userId ?? ''),
          username: String(raw.createdBy.username ?? ''),
          fullName: String(raw.createdBy.fullName ?? '')
        }
      : null;

    const updatedBy: ReadingUpdater[] = Array.isArray(raw.updatedBy)
      ? raw.updatedBy.map((u) => ({
          userId: String(u.userId ?? ''),
          username: String(u.username ?? ''),
          fullName: String(u.fullName ?? ''),
          updatedAt: u.updatedAt ?? null
        }))
      : [];

    const photos: ReadingPhoto[] = Array.isArray(raw.photos)
      ? raw.photos.map((p) => ({
          photoId: Number(p.photoId),
          url: String(p.url ?? ''),
          description: p.description ?? null,
          createdAt: p.createdAt ?? null
        }))
      : [];

    const observations: ReadingObservation[] = Array.isArray(raw.observations)
      ? raw.observations.map((o) => ({
          observationId: Number(o.observationId),
          title: String(o.title ?? ''),
          description: o.description ?? null,
          createdAt: o.createdAt ?? null
        }))
      : [];

    return {
      readingId: Number(raw.readingId),
      connectionId: String(raw.connectionId ?? ''),
      address: raw.address ?? null,
      readingCode: raw.readingCode ?? null,
      cardId: raw.cardId ?? null,
      clientName: raw.clientName ?? null,
      meterNumber: raw.meterNumber ?? null,
      readingYear: Number(raw.readingYear),
      readingMonthName: String(raw.readingMonthName ?? ''),
      readingMonth: String(raw.readingMonth ?? ''),
      readingDate: raw.readingDate,
      readingTime: raw.readingTime ?? null,
      previousReading: Number(raw.previousReading ?? 0),
      currentReading: Number(raw.currentReading ?? 0),
      consumption: Number(raw.consumption ?? 0),
      observation: raw.observation ?? null,
      readingValue: Number(raw.readingValue ?? 0),
      locationReading,
      createdBy,
      updatedBy,
      photos,
      observations
    };
  }
}
