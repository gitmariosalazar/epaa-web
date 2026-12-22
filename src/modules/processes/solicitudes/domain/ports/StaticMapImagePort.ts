/**
 * DOMAIN PORT (DIP) — StaticMapImagePort
 */

import type {
  MapCaptureProviderPreference,
  StaticMapType
} from '../models/OfficialSolicitudForm';

export interface StaticMapCaptureRequest {
  readonly lat: number;
  readonly lng: number;
  readonly zoom: number;
  readonly width: number;
  readonly height: number;
  readonly mapType: StaticMapType;
  readonly providerPreference?: MapCaptureProviderPreference;
}

export interface StaticMapCaptureResult {
  readonly dataUrl: string;
  readonly provider: 'google-static' | 'openstreetmap' | 'esri-satellite';
}

export interface StaticMapImagePort {
  captureStaticMap(
    request: StaticMapCaptureRequest
  ): Promise<StaticMapCaptureResult>;
}
