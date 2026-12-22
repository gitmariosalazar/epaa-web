/**
 * INFRASTRUCTURE ADAPTER (DIP + OCP) — CompositeStaticMapAdapter
 *
 * Implements `StaticMapImagePort` using a resilient multi-provider strategy:
 *  1. Google Maps Static API (when `providerPreference !== 'free'`, API key exists,
 *     and Static API has not returned 403 in this session).
 *  2. Free CORS-enabled tile compositors on HTML5 Canvas:
 *     - `roadmap` → OpenStreetMap (`tile.openstreetmap.org`)
 *     - `hybrid`  → Esri World Imagery satellite + Esri road/place labels
 *
 * Circuit-breaker: if Google Static API responds 403 (API not yet enabled / restricted),
 * it disables further Google Static calls for the remainder of the session so the
 * browser console stays clean while seamlessly rendering the free map tiles.
 */

import type {
  StaticMapCaptureRequest,
  StaticMapCaptureResult,
  StaticMapImagePort
} from '../../domain/ports/StaticMapImagePort';

const TILE_SIZE = 256;

let googleStaticForbiddenInSession = false;

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo convertir la imagen del mapa.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo imagen de mapa.'));
    reader.readAsDataURL(blob);
  });
}

function loadCrossOriginImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`No se pudo cargar el tile: ${url}`));
    img.src = url;
  });
}

function latLngToWorldTileCoords(
  lat: number,
  lng: number,
  zoom: number
): { x: number; y: number } {
  const n = Math.pow(2, zoom);
  const latRad = (lat * Math.PI) / 180;
  const x = ((lng + 180) / 360) * n;
  const y =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

type TileLayerUrlBuilder = (z: number, x: number, y: number) => string;

const OSM_ROAD_LAYER: TileLayerUrlBuilder = (z, x, y) =>
  `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

const ESRI_SATELLITE_LAYER: TileLayerUrlBuilder = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;

const ESRI_TRANSPORTATION_LABELS_LAYER: TileLayerUrlBuilder = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/${z}/${y}/${x}`;

const ESRI_PLACES_LABELS_LAYER: TileLayerUrlBuilder = (z, x, y) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`;

export class CompositeStaticMapAdapter implements StaticMapImagePort {
  private readonly googleMapsApiKey: string;

  constructor(googleMapsApiKey?: string) {
    this.googleMapsApiKey =
      googleMapsApiKey ??
      (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ??
      '';
  }

  async captureStaticMap(
    request: StaticMapCaptureRequest
  ): Promise<StaticMapCaptureResult> {
    const shouldTryGoogle =
      request.providerPreference !== 'free' &&
      Boolean(this.googleMapsApiKey.trim()) &&
      !googleStaticForbiddenInSession;

    if (shouldTryGoogle) {
      const googleDataUrl = await this.tryGoogleStaticMap(request);
      if (googleDataUrl) {
        return {
          dataUrl: googleDataUrl,
          provider: 'google-static'
        };
      }
    }

    if (request.mapType === 'hybrid') {
      const satDataUrl = await this.composeTileLayersCanvas(
        request,
        [
          ESRI_SATELLITE_LAYER,
          ESRI_TRANSPORTATION_LABELS_LAYER,
          ESRI_PLACES_LABELS_LAYER
        ],
        '© Esri World Imagery · EPAA'
      );
      return {
        dataUrl: satDataUrl,
        provider: 'esri-satellite'
      };
    }

    const osmDataUrl = await this.composeTileLayersCanvas(
      request,
      [OSM_ROAD_LAYER],
      '© OpenStreetMap · EPAA'
    );
    return {
      dataUrl: osmDataUrl,
      provider: 'openstreetmap'
    };
  }

  private async tryGoogleStaticMap(
    request: StaticMapCaptureRequest
  ): Promise<string | null> {
    try {
      const clampedW = Math.min(640, Math.max(320, Math.round(request.width)));
      const clampedH = Math.min(640, Math.max(240, Math.round(request.height)));
      const zoom = Math.min(20, Math.max(12, Math.round(request.zoom)));

      const params = new URLSearchParams({
        center: `${request.lat},${request.lng}`,
        zoom: String(zoom),
        size: `${clampedW}x${clampedH}`,
        scale: '2',
        maptype: request.mapType,
        language: 'es',
        markers: `color:red|label:P|${request.lat},${request.lng}`,
        key: this.googleMapsApiKey
      });

      const response = await fetch(
        `https://maps.googleapis.com/maps/api/staticmap?${params.toString()}`,
        { mode: 'cors' }
      );

      if (response.status === 403) {
        googleStaticForbiddenInSession = true;
        return null;
      }

      if (!response.ok) {
        return null;
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.startsWith('image/')) {
        return null;
      }

      const blob = await response.blob();
      if (blob.size < 1024) {
        return null;
      }

      return await blobToDataUrl(blob);
    } catch {
      return null;
    }
  }

  private async composeTileLayersCanvas(
    request: StaticMapCaptureRequest,
    layers: readonly TileLayerUrlBuilder[],
    attribution: string
  ): Promise<string> {
    const maxZoomForFreeTiles = request.mapType === 'hybrid' ? 18 : 19;
    const zoom = Math.min(maxZoomForFreeTiles, Math.max(13, Math.round(request.zoom)));
    const width = Math.max(400, Math.round(request.width));
    const height = Math.max(280, Math.round(request.height));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo inicializar el lienzo del mapa.');
    }

    ctx.fillStyle = request.mapType === 'hybrid' ? '#1e293b' : '#e8edf3';
    ctx.fillRect(0, 0, width, height);

    const centerTile = latLngToWorldTileCoords(request.lat, request.lng, zoom);
    const centerPixelX = centerTile.x * TILE_SIZE;
    const centerPixelY = centerTile.y * TILE_SIZE;

    const topLeftPixelX = centerPixelX - width / 2;
    const topLeftPixelY = centerPixelY - height / 2;

    const startTileX = Math.floor(topLeftPixelX / TILE_SIZE);
    const endTileX = Math.floor((topLeftPixelX + width) / TILE_SIZE);
    const startTileY = Math.floor(topLeftPixelY / TILE_SIZE);
    const endTileY = Math.floor((topLeftPixelY + height) / TILE_SIZE);
    const maxTileIndex = Math.pow(2, zoom) - 1;

    // Render layer by layer so label overlays always paint above satellite imagery
    for (const buildUrl of layers) {
      const layerTiles: Promise<{
        img: HTMLImageElement;
        drawX: number;
        drawY: number;
      } | null>[] = [];

      for (let tx = startTileX; tx <= endTileX; tx += 1) {
        for (let ty = startTileY; ty <= endTileY; ty += 1) {
          if (ty < 0 || ty > maxTileIndex) continue;
          const wrappedX =
            ((tx % (maxTileIndex + 1)) + (maxTileIndex + 1)) % (maxTileIndex + 1);
          const url = buildUrl(zoom, wrappedX, ty);
          const drawX = Math.round(tx * TILE_SIZE - topLeftPixelX);
          const drawY = Math.round(ty * TILE_SIZE - topLeftPixelY);

          layerTiles.push(
            loadCrossOriginImage(url)
              .then((img) => ({ img, drawX, drawY }))
              .catch(() => null)
          );
        }
      }

      const loaded = await Promise.all(layerTiles);
      for (const item of loaded) {
        if (item) {
          ctx.drawImage(item.img, item.drawX, item.drawY, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    this.drawPropertyPin(ctx, width / 2, height / 2);
    this.drawNorthCompass(ctx, width - 34, 34);

    // Subtle attribution pill in bottom-right corner
    ctx.font = '10px sans-serif';
    const textW = ctx.measureText(attribution).width;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(width - textW - 16, height - 20, textW + 12, 16);
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'right';
    ctx.fillText(attribution, width - 8, height - 8);

    return canvas.toDataURL('image/png');
  }

  private drawPropertyPin(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.2)';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.bezierCurveTo(cx - 12, cy - 12, cx - 12, cy - 28, cx, cy - 28);
    ctx.bezierCurveTo(cx + 12, cy - 28, cx + 12, cy - 12, cx, cy);
    ctx.closePath();
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy - 19, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.font = 'bold 11px sans-serif';
    const label = 'PREDIO';
    const pillW = ctx.measureText(label).width + 12;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.92)';
    ctx.fillRect(cx - pillW / 2, cy + 5, pillW, 18);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 18);
    ctx.restore();
  }

  private drawNorthCompass(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number
  ): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#1e3a8a';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy - 13);
    ctx.lineTo(cx - 5, cy + 2);
    ctx.lineTo(cx, cy - 2);
    ctx.lineTo(cx + 5, cy + 2);
    ctx.closePath();
    ctx.fillStyle = '#1e3a8a';
    ctx.fill();

    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy + 14);
    ctx.restore();
  }
}
