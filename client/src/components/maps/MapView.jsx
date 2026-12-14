import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Box, Typography } from '@mui/material';

// Fix leaflet default icon issues in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapView({
  center = [12.9716, 77.5946], // Bangalore default
  zoom = 13,
  markers = [],
  showRadius = false,
  radiusM = 1000,
  height = '400px',
}) {
  return (
    <Box sx={{ height, width: '100%', borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {showRadius && (
          <>
            <Circle center={center} radius={1000} pathOptions={{ color: '#1B5E20', fillOpacity: 0.08 }} />
            <Circle center={center} radius={2000} pathOptions={{ color: '#E65100', fillOpacity: 0.04 }} />
            <Circle center={center} radius={5000} pathOptions={{ color: '#01579B', fillOpacity: 0.02 }} />
          </>
        )}

        {markers.map((m, idx) => (
          <Marker key={idx} position={[Number(m.lat), Number(m.lng)]}>
            {m.title && (
              <Popup>
                <Typography variant="subtitle2" fontWeight="bold">
                  {m.title}
                </Typography>
                {m.subtitle && (
                  <Typography variant="caption" color="text.secondary" display="block">
                    {m.subtitle}
                  </Typography>
                )}
              </Popup>
            )}
          </Marker>
        ))}
      </MapContainer>
    </Box>
  );
}

export default MapView;
