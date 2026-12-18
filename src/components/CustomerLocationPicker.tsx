import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import { Loader2, LocateFixed, MapPin, ShieldCheck, X } from 'lucide-react';
import type { LatLngPoint } from '../types.ts';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
const ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
const FALLBACK_CENTER: LatLngPoint = { lat: 23.2089, lng: 82.1965 };

type PermissionUiState = 'idle' | 'requesting' | 'granted' | 'denied' | 'unsupported' | 'error';

interface CustomerLocationPickerProps {
  location: LatLngPoint | null;
  address: string;
  onChange: (nextLocation: LatLngPoint | null, nextAddress?: string) => void;
  compact?: boolean;
}

function isQuotaExhaustedError(err: unknown): boolean {
  if (!err) return false;
  const text = typeof err === 'string'
    ? err
    : err instanceof Error
      ? `${err.name} ${err.message}`
      : JSON.stringify(err);
  return (
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('QuotaExceeded') ||
    text.includes('429')
  );
}

function notifyQuotaExceeded(): void {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}

interface InnerMapProps {
  location: LatLngPoint | null;
  onSelectLocation: (
    point: LatLngPoint,
    resolvedAddress?: string,
    viewport?: google.maps.LatLngBounds | null,
    fromUserPin?: boolean,
  ) => void;
  onGeocodePin: (point: LatLngPoint) => void;
  focusNonce: number;
  viewportRef: React.MutableRefObject<google.maps.LatLngBounds | null>;
}

const PlaceSearchBox: React.FC<{
  biasCenter: LatLngPoint;
  onPlacePicked: (
    point: LatLngPoint,
    formattedAddress: string,
    viewport: google.maps.LatLngBounds | null,
  ) => void;
  onStatusMessage: (msg: string) => void;
}> = ({ biasCenter, onPlacePicked, onStatusMessage }) => {
  const placesLib = useMapsLibrary('places');
  const hostRef = useRef<HTMLDivElement>(null);
  const pickedRef = useRef(onPlacePicked);
  const statusRef = useRef(onStatusMessage);

  useEffect(() => {
    pickedRef.current = onPlacePicked;
    statusRef.current = onStatusMessage;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!placesLib || !host) return;

    const autocomplete = new placesLib.PlaceAutocompleteElement({
      includedRegionCodes: ['in'],
      internalUsageAttributionIds: [ATTRIBUTION_ID],
      locationBias: {
        center: biasCenter,
        radius: 15000,
      },
      placeholder: 'Search area, street, or landmark…',
      requestedLanguage: 'en',
      requestedRegion: 'IN',
    });

    autocomplete.style.width = '100%';
    autocomplete.style.display = 'block';

    const handleSelect = async (event: google.maps.places.PlacePredictionSelectEvent) => {
      try {
        const place = event.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['location', 'viewport', 'formattedAddress', 'displayName'],
        });
        if (!place.location) {
          statusRef.current('Could not find coordinates for that place. Tap the map to pin it.');
          return;
        }
        const point: LatLngPoint = {
          lat: Number(place.location.lat().toFixed(6)),
          lng: Number(place.location.lng().toFixed(6)),
        };
        const label = (place.formattedAddress || place.displayName || '').trim().slice(0, 240);
        pickedRef.current(point, label, place.viewport ?? null);
      } catch (err) {
        if (isQuotaExhaustedError(err)) {
          notifyQuotaExceeded();
        }
        statusRef.current('Address search is temporarily unavailable. You can tap the map or type your address below.');
      }
    };

    const listener = (ev: google.maps.places.PlacePredictionSelectEvent) => {
      void handleSelect(ev);
    };
    autocomplete.addEventListener('gmp-select', listener);
    host.innerHTML = '';
    host.appendChild(autocomplete);

    return () => {
      autocomplete.removeEventListener('gmp-select', listener);
      if (host.contains(autocomplete)) {
        host.removeChild(autocomplete);
      }
    };
    // biasCenter primitives kept stable so element is not recreated on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placesLib]);

  return (
    <div
      ref={hostRef}
      aria-label="Search delivery location"
      className="rounded-xl overflow-hidden border border-primary-900/15 dark:border-white/15 bg-white/80 dark:bg-black/30"
    />
  );
};

const InteractiveDeliveryMap: React.FC<InnerMapProps> = ({
  location,
  onSelectLocation,
  onGeocodePin,
  focusNonce,
  viewportRef,
}) => {
  const map = useMap();
  const geocodingLib = useMapsLibrary('geocoding');

  const pinLat = location?.lat ?? null;
  const pinLng = location?.lng ?? null;

  useEffect(() => {
    if (!map || pinLat === null || pinLng === null) return;
    if (viewportRef.current) {
      map.fitBounds(viewportRef.current);
      viewportRef.current = null;
      return;
    }
    map.panTo({ lat: pinLat, lng: pinLng });
    const currentZoom = map.getZoom() ?? 14;
    if (currentZoom < 15) map.setZoom(16);
  }, [map, pinLat, pinLng, focusNonce, viewportRef]);

  const reverseGeocode = useCallback(
    async (point: LatLngPoint) => {
      if (!geocodingLib) {
        onGeocodePin(point);
        return;
      }
      try {
        const geocoder = new geocodingLib.Geocoder();
        const { results } = await geocoder.geocode({ location: point });
        const best = results?.[0]?.formatted_address?.trim().slice(0, 240);
        if (best) {
          onSelectLocation(point, best, null, true);
        } else {
          onGeocodePin(point);
        }
      } catch (err) {
        if (isQuotaExhaustedError(err)) {
          notifyQuotaExceeded();
        }
        // Reverse geocoding is best-effort; keep pinned coordinates even if unavailable.
        onGeocodePin(point);
      }
    },
    [geocodingLib, onGeocodePin, onSelectLocation],
  );

  const handleMapClick = useCallback(
    (e: MapMouseEvent) => {
      const ll = e.detail.latLng;
      if (!ll) return;
      const point: LatLngPoint = {
        lat: Number(ll.lat.toFixed(6)),
        lng: Number(ll.lng.toFixed(6)),
      };
      void reverseGeocode(point);
    },
    [reverseGeocode],
  );

  const handleMarkerDragEnd = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const point: LatLngPoint = {
        lat: Number(e.latLng.lat().toFixed(6)),
        lng: Number(e.latLng.lng().toFixed(6)),
      };
      void reverseGeocode(point);
    },
    [reverseGeocode],
  );

  return (
    <div className="relative w-full h-56 rounded-2xl overflow-hidden border border-primary-900/15 dark:border-white/15">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={[ATTRIBUTION_ID]}
        defaultCenter={location ?? FALLBACK_CENTER}
        defaultZoom={location ? 16 : 14}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        onClick={handleMapClick}
      >
        {location && (
          <AdvancedMarker
            position={location}
            draggable
            onDragEnd={handleMarkerDragEnd}
            title="Delivery pin (drag to adjust)"
          >
            <Pin background="#d9822b" borderColor="#4a2410" glyphColor="#ffffff" />
          </AdvancedMarker>
        )}
      </GoogleMap>
    </div>
  );
};

const LocationPickerContent: React.FC<CustomerLocationPickerProps> = ({
  location,
  address,
  onChange,
  compact = false,
}) => {
  const geocodingLib = useMapsLibrary('geocoding');
  const [permState, setPermState] = useState<PermissionUiState>(
    () => (location ? 'granted' : 'idle'),
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [focusNonce, setFocusNonce] = useState(0);
  const viewportRef = useRef<google.maps.LatLngBounds | null>(null);

  useEffect(() => {
    if (!('permissions' in navigator) || typeof navigator.permissions?.query !== 'function') return;
    let active = true;
    void navigator.permissions
      .query({ name: 'geolocation' })
      .then((status) => {
        if (!active) return;
        if (status.state === 'denied') setPermState('denied');
        status.onchange = () => {
          if (!active) return;
          if (status.state === 'denied') setPermState('denied');
          else if (status.state === 'prompt' && !location) setPermState('idle');
        };
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [location]);

  const reverseLookup = useCallback(
    async (point: LatLngPoint) => {
      if (!geocodingLib) return undefined;
      try {
        const geocoder = new geocodingLib.Geocoder();
        const { results } = await geocoder.geocode({ location: point });
        return results?.[0]?.formatted_address?.trim().slice(0, 240);
      } catch (err) {
        if (isQuotaExhaustedError(err)) {
          notifyQuotaExceeded();
        }
        return undefined;
      }
    },
    [geocodingLib],
  );

  const requestCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setPermState('unsupported');
      setStatusMessage('Location access is not supported on this browser. Search or tap the map below.');
      return;
    }
    setPermState('requesting');
    setStatusMessage('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const point: LatLngPoint = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setPermState('granted');
        viewportRef.current = null;
        setFocusNonce((n) => n + 1);
        const formatted = await reverseLookup(point);
        if (formatted) {
          onChange(point, formatted);
          setStatusMessage('Location pinned and address updated. Drag the pin if needed.');
        } else {
          onChange(point, address);
          setStatusMessage('GPS pin dropped. Please check or complete your street address below.');
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setPermState('denied');
          setStatusMessage('Location permission denied. You can enable it in browser settings, or search / tap the map.');
        } else if (err.code === err.TIMEOUT) {
          setPermState('error');
          setStatusMessage('Location request timed out. Try again or tap your spot on the map.');
        } else {
          setPermState('error');
          setStatusMessage('Could not detect your location. Search or tap the map to drop a pin.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  const clearLocation = () => {
    onChange(null, address);
    setPermState('idle');
    setStatusMessage('Delivery pin cleared.');
  };

  const handleSelectLocation = useCallback(
    (
      point: LatLngPoint,
      resolvedAddress?: string,
      viewport?: google.maps.LatLngBounds | null,
      fromUserPin?: boolean,
    ) => {
      viewportRef.current = viewport ?? null;
      setFocusNonce((n) => n + 1);
      setPermState('granted');
      onChange(point, resolvedAddress ?? address);
      setStatusMessage(
        fromUserPin
          ? 'Pin updated. Add house/flat details if needed.'
          : 'Address selected on map.',
      );
    },
    [address, onChange],
  );

  const handleGeocodePinOnly = useCallback(
    (point: LatLngPoint) => {
      viewportRef.current = null;
      setFocusNonce((n) => n + 1);
      setPermState('granted');
      onChange(point, address);
      setStatusMessage('Pin saved. Please verify your delivery address in the text box.');
    },
    [address, onChange],
  );

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <MapPin className="w-4 h-4 text-primary-600 shrink-0" />
          <span>{compact ? 'Delivery pin' : 'Set your delivery location'}</span>
        </div>
        <div className="flex items-center gap-2">
          {location && (
            <button
              type="button"
              onClick={clearLocation}
              className="btn btn-soft px-2.5 py-1.5 text-xs"
            >
              <X className="w-3.5 h-3.5" /> Clear pin
            </button>
          )}
          <button
            type="button"
            disabled={permState === 'requesting'}
            onClick={requestCurrentLocation}
            className="btn btn-gloss px-3 py-1.5 text-xs"
          >
            {permState === 'requesting' ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Locating…</>
            ) : (
              <><LocateFixed className="w-3.5 h-3.5" /> Use my location</>
            )}
          </button>
        </div>
      </div>

      <PlaceSearchBox
        biasCenter={location ?? FALLBACK_CENTER}
        onPlacePicked={(pt, formatted, vp) => handleSelectLocation(pt, formatted, vp)}
        onStatusMessage={setStatusMessage}
      />

      <InteractiveDeliveryMap
        location={location}
        onSelectLocation={handleSelectLocation}
        onGeocodePin={handleGeocodePinOnly}
        focusNonce={focusNonce}
        viewportRef={viewportRef}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-75">
        <span className="flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-primary-600 shrink-0" />
          {location
            ? `Pinned (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}) · Tap map or drag pin to adjust.`
            : 'Location is optional. Allow access, search, or tap the map to drop a pin.'}
        </span>
      </div>

      {statusMessage && (
        <p role="status" className="text-xs font-medium text-primary-700 dark:text-primary-200">
          {statusMessage}
        </p>
      )}

      <p className="text-[10px] opacity-60 leading-snug">
        Powered by Google Maps · Subject to{' '}
        <a
          href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Google Maps Terms
        </a>{' '}
        and{' '}
        <a
          href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Privacy Policy
        </a>.
      </p>
    </div>
  );
};

export const CustomerLocationPicker: React.FC<CustomerLocationPickerProps> = (props) => {
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="glass rounded-2xl p-3 text-xs opacity-75">
        Map pin is unavailable right now. Please enter your complete delivery address below.
      </div>
    );
  }

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="en" region="IN">
      <LocationPickerContent {...props} />
    </APIProvider>
  );
};
