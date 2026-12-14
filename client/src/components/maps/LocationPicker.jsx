import React from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Box, Typography } from '@mui/material';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function LocationPicker({
  value = { lat: 12.9716, lng: 77.5946 },
  onChange,
  height = '350px',
}) {
  const handleSelect = (lat, lng) => {
    if (onChange) {
      onChange({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
    }
  };

  const center = [value.lat || 12.9716, value.lng || 77.5946];

  return (
    <Box sx={{ height, width: '100%', borderRadius: 2, overflow: 'hidden', border: '1px solid #ccc' }}>
      <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickHandler onLocationSelect={handleSelect} />
        {value.lat && value.lng && <Marker position={[value.lat, value.lng]} />}
      </MapContainer>
      <Box p={1} bgcolor="background.paper" borderTop="1px solid #eee">
        <Typography variant="caption" color="text.secondary">
          Click on the map to pin exact property parcel coordinates: <strong>Lat: {value.lat}, Lng: {value.lng}</strong>
        </Typography>
      </Box>
    </Box>
  );
}

export default LocationPicker;
