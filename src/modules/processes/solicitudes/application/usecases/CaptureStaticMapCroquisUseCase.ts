/**
 * APPLICATION — CaptureStaticMapCroquisUseCase
 *
 * SRP: Validates coordinates and delegates static map retrieval to `StaticMapImagePort`.
 * DIP: Decoupled from Google Maps / OpenStreetMap infrastructure implementations.
 */

import type {
  StaticMapCaptureRequest,
  StaticMapCaptureResult,
  StaticMapImagePort
} from '../../domain/ports/StaticMapImagePort';

export class CaptureStaticMapCroquisUseCase {
  private readonly mapPort: StaticMapImagePort;

  constructor(mapPort: StaticMapImagePort) {
    this.mapPort = mapPort;
  }

  async execute(
    request: StaticMapCaptureRequest
  ): Promise<StaticMapCaptureResult> {
    if (
      !Number.isFinite(request.lat) ||
      !Number.isFinite(request.lng) ||
      request.lat < -90 ||
      request.lat > 90 ||
      request.lng < -180 ||
      request.lng > 180
    ) {
      throw new Error('Las coordenadas seleccionadas no son válidas.');
    }

    return this.mapPort.captureStaticMap(request);
  }
}
