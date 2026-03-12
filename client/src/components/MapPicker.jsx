import { useCallback, useState } from 'react';
import { GoogleMap, useJsApiLoader, Marker } from '@react-google-maps/api';

const MAP_CONTAINER_STYLE = {
  width: '100%',
  height: '100%',
};

const DEFAULT_CENTER = {
  lat: -6.2088,
  lng: 106.8456,
};

const MAP_OPTIONS = {
  disableDefaultUI: false,
  zoomControl: true,
  streetViewControl: false,
  mapTypeControl: false,
  fullscreenControl: false,
  styles: [
    { elementType: 'geometry', stylers: [{ color: '#1d2c4d' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
    { featureType: 'water', elementType: 'geometry.fill', stylers: [{ color: '#0e1626' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#304a7d' }] },
    { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#255763' }] },
  ],
};

export default function MapPicker({ lat, lng, onLocationChange }) {
  const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
  });

  const [markerPosition, setMarkerPosition] = useState({
    lat: lat || DEFAULT_CENTER.lat,
    lng: lng || DEFAULT_CENTER.lng,
  });

  const onMapClick = useCallback(
    (e) => {
      const newLat = e.latLng.lat();
      const newLng = e.latLng.lng();
      setMarkerPosition({ lat: newLat, lng: newLng });
      onLocationChange(newLat, newLng);
    },
    [onLocationChange]
  );

  const onMarkerDragEnd = useCallback(
    (e) => {
      const newLat = e.latLng.lat();
      const newLng = e.latLng.lng();
      setMarkerPosition({ lat: newLat, lng: newLng });
      onLocationChange(newLat, newLng);
    },
    [onLocationChange]
  );

  // Fallback jika API key tidak ada
  if (!GOOGLE_MAPS_API_KEY) {
    return (
      <div className="map-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1e293b', flexDirection: 'column', gap: '8px' }}>
        <span style={{ fontSize: '2rem' }}>🗺️</span>
        <span style={{ color: '#94a3b8', fontSize: '0.85rem', textAlign: 'center', padding: '0 16px' }}>
          Google Maps API Key belum dikonfigurasi.
          <br />
          Set <code>VITE_GOOGLE_MAPS_API_KEY</code> di file <code>.env</code>
        </span>
        <div style={{ marginTop: '8px', display: 'flex', gap: '12px', fontSize: '0.82rem', color: '#64748b' }}>
          <span>Lat: {markerPosition.lat.toFixed(6)}</span>
          <span>Lng: {markerPosition.lng.toFixed(6)}</span>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="map-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ef4444' }}>
        Gagal memuat Google Maps
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="map-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="spinner" style={{ borderTopColor: '#16a34a' }}></span>
      </div>
    );
  }

  return (
    <div className="map-container">
      <GoogleMap
        mapContainerStyle={MAP_CONTAINER_STYLE}
        center={markerPosition}
        zoom={13}
        onClick={onMapClick}
        options={MAP_OPTIONS}
      >
        <Marker
          position={markerPosition}
          draggable
          onDragEnd={onMarkerDragEnd}
        />
      </GoogleMap>
    </div>
  );
}
