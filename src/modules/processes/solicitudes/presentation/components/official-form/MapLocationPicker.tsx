/**
 * PRESENTATION (SRP) — MapLocationPicker
 *
 * Interactive Google Maps picker for locating the property (capturing WGS84 coordinates)
 * and generating a CORS-safe static map background for the CroquisEditor canvas.
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  type MapCameraChangedEvent,
  type MapMouseEvent
} from '@vis.gl/react-google-maps';
import { Camera, Compass, Layers, Loader2, MapPin } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type {
  MapCaptureProviderPreference,
  MapCoordinates,
  StaticMapType
} from '../../../domain/models/OfficialSolicitudForm';
import { EPAA_DEFAULT_MAP_CENTER } from '../../../domain/policies/OfficialSolicitudFormPolicy';
import { CaptureStaticMapCroquisUseCase } from '../../../application/usecases/CaptureStaticMapCroquisUseCase';
import { CompositeStaticMapAdapter } from '../../../infrastructure/maps/CompositeStaticMapAdapter';

interface MapLocationPickerProps {
  coordinates: MapCoordinates | null;
  onCoordinatesChange: (coords: MapCoordinates) => void;
  onMapCaptured?: (result: {
    dataUrl: string;
    coordinates: MapCoordinates;
    provider: 'google-static' | 'openstreetmap' | 'esri-satellite';
  }) => void;
  showCaptureAction?: boolean;
}

export const MapLocationPicker: React.FC<MapLocationPickerProps> = ({
  coordinates,
  onCoordinatesChange,
  onMapCaptured,
  showCaptureAction = true
}) => {
  const apiKey =
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
  const mapId =
    (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID as string | undefined) ||
    'DEMO_MAP_ID';

  const captureUseCase = useMemo(
    () => new CaptureStaticMapCroquisUseCase(new CompositeStaticMapAdapter(apiKey)),
    [apiKey]
  );

  const [cameraCenter, setCameraCenter] = useState<{ lat: number; lng: number }>({
    lat: coordinates?.lat ?? EPAA_DEFAULT_MAP_CENTER.lat,
    lng: coordinates?.lng ?? EPAA_DEFAULT_MAP_CENTER.lng
  });
  const [zoom, setZoom] = useState<number>(
    coordinates?.zoom ?? EPAA_DEFAULT_MAP_CENTER.zoom
  );
  const [mapType, setMapType] = useState<StaticMapType>('roadmap');
  const [providerPreference, setProviderPreference] =
    useState<MapCaptureProviderPreference>('auto');
  const [isLocating, setIsLocating] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activePin: MapCoordinates = coordinates ?? {
    lat: cameraCenter.lat,
    lng: cameraCenter.lng,
    zoom
  };

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      const latLng = event.detail.latLng;
      if (!latLng) return;
      const next: MapCoordinates = {
        lat: Number(latLng.lat.toFixed(6)),
        lng: Number(latLng.lng.toFixed(6)),
        zoom
      };
      setCameraCenter({ lat: next.lat, lng: next.lng });
      onCoordinatesChange(next);
      setErrorMessage(null);
    },
    [onCoordinatesChange, zoom]
  );

  const handleCameraChanged = useCallback((event: MapCameraChangedEvent) => {
    const nextZoom = event.detail.zoom;
    if (Number.isFinite(nextZoom)) {
      setZoom(Math.round(nextZoom));
    }
  }, []);

  const handleUseCurrentGps = useCallback(() => {
    if (!navigator.geolocation) {
      setErrorMessage('Tu navegador no soporta geolocalización GPS.');
      return;
    }
    setIsLocating(true);
    setErrorMessage(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next: MapCoordinates = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          zoom: 18
        };
        setCameraCenter({ lat: next.lat, lng: next.lng });
        setZoom(18);
        onCoordinatesChange(next);
        setIsLocating(false);
      },
      () => {
        setErrorMessage(
          'No se pudo obtener tu ubicación GPS. Haz clic directamente sobre el mapa para marcar el predio.'
        );
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [onCoordinatesChange]);

  const handleCaptureToCroquis = useCallback(async () => {
    if (!onMapCaptured) return;
    setIsCapturing(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const targetCoords: MapCoordinates = {
        lat: activePin.lat,
        lng: activePin.lng,
        zoom
      };
      onCoordinatesChange(targetCoords);

      const captured = await captureUseCase.execute({
        lat: targetCoords.lat,
        lng: targetCoords.lng,
        zoom: targetCoords.zoom,
        width: 800,
        height: 500,
        mapType,
        providerPreference
      });

      onMapCaptured({
        dataUrl: captured.dataUrl,
        coordinates: targetCoords,
        provider: captured.provider
      });

      const providerLabel =
        captured.provider === 'google-static'
          ? 'Google Maps'
          : captured.provider === 'esri-satellite'
            ? 'Satélite Esri gratuito'
            : 'OpenStreetMap gratuito';

      setStatusMessage(
        `Mapa capturado (${providerLabel}). Ahora puedes agregar nombres de calles o dibujar encima.`
      );
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'No se pudo capturar la imagen del mapa.'
      );
    } finally {
      setIsCapturing(false);
    }
  }, [
    activePin,
    captureUseCase,
    mapType,
    onCoordinatesChange,
    onMapCaptured,
    providerPreference,
    zoom
  ]);

  return (
    <div className="map-picker-panel">
      <div className="map-picker-panel__toolbar">
        <div className="map-picker-panel__coords">
          <MapPin size={15} />
          <span>
            Lat: <strong>{activePin.lat.toFixed(6)}</strong> · Lng:{' '}
            <strong>{activePin.lng.toFixed(6)}</strong>
          </span>
        </div>

        <div className="map-picker-panel__actions">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<Layers size={14} />}
            onClick={() =>
              setMapType((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))
            }
          >
            {mapType === 'roadmap' ? 'Vista Satélite' : 'Vista Calles'}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={
              isLocating ? (
                <Loader2 size={14} className="official-spin" />
              ) : (
                <Compass size={14} />
              )
            }
            disabled={isLocating}
            onClick={handleUseCurrentGps}
          >
            Mi ubicación GPS
          </Button>

          {showCaptureAction && onMapCaptured && (
            <>
              <select
                aria-label="Fuente de captura del mapa"
                className="croquis-width-select"
                value={providerPreference}
                onChange={(e) =>
                  setProviderPreference(
                    e.target.value === 'free' ? 'free' : 'auto'
                  )
                }
                title="Elige si capturar con Google Maps (con respaldo gratuito) o directamente con mapa gratuito OSM / Satélite Esri"
              >
                <option value="auto">Fuente: Google (auto)</option>
                <option value="free">Fuente: Gratuito (OSM / Satélite)</option>
              </select>

              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={
                  isCapturing ? (
                    <Loader2 size={14} className="official-spin" />
                  ) : (
                    <Camera size={14} />
                  )
                }
                disabled={isCapturing}
                onClick={handleCaptureToCroquis}
              >
                {isCapturing ? 'Capturando...' : 'Usar mapa en el Croquis'}
              </Button>
            </>
          )}
        </div>
      </div>

      {apiKey ? (
        <div className="map-picker-panel__viewport">
          <APIProvider apiKey={apiKey} libraries={['marker']}>
            <GoogleMap
              defaultCenter={cameraCenter}
              center={cameraCenter}
              defaultZoom={zoom}
              mapId={mapId}
              mapTypeId={mapType}
              gestureHandling="greedy"
              streetViewControl={false}
              fullscreenControl={false}
              onClick={handleMapClick}
              onCameraChanged={handleCameraChanged}
              style={{ width: '100%', height: '300px' }}
            >
              <AdvancedMarker
                position={{ lat: activePin.lat, lng: activePin.lng }}
                draggable
                onDragEnd={(ev) => {
                  const pos = ev.latLng;
                  if (!pos) return;
                  const next: MapCoordinates = {
                    lat: Number(pos.lat().toFixed(6)),
                    lng: Number(pos.lng().toFixed(6)),
                    zoom
                  };
                  setCameraCenter({ lat: next.lat, lng: next.lng });
                  onCoordinatesChange(next);
                }}
              />
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div className="map-picker-panel__fallback">
          <p>
            Clave de Google Maps no configurada en este entorno. Puedes usar{' '}
            <strong>Mi ubicación GPS</strong> o ingresar las coordenadas manualmente
            para generar el mapa base con OpenStreetMap:
          </p>
          <div className="map-picker-panel__manual-grid">
            <label>
              <span>Latitud</span>
              <input
                type="number"
                step="0.000001"
                value={activePin.lat}
                onChange={(e) => {
                  const lat = Number(e.target.value);
                  if (Number.isFinite(lat)) {
                    setCameraCenter((prev) => ({ ...prev, lat }));
                    onCoordinatesChange({ lat, lng: activePin.lng, zoom });
                  }
                }}
              />
            </label>
            <label>
              <span>Longitud</span>
              <input
                type="number"
                step="0.000001"
                value={activePin.lng}
                onChange={(e) => {
                  const lng = Number(e.target.value);
                  if (Number.isFinite(lng)) {
                    setCameraCenter((prev) => ({ ...prev, lng }));
                    onCoordinatesChange({ lat: activePin.lat, lng, zoom });
                  }
                }}
              />
            </label>
          </div>
        </div>
      )}

      <p className="map-picker-panel__hint">
        Haz clic sobre el mapa o arrastra el marcador rojo hasta tu predio y luego
        presiona <strong>&quot;Usar mapa en el Croquis&quot;</strong>.
      </p>

      {statusMessage && (
        <div className="official-alert official-alert--success">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="official-alert official-alert--error">{errorMessage}</div>
      )}
    </div>
  );
};
