import React from 'react';
import { Chip } from '@mui/material';

function RiskBadge({ level, size = 'small' }) {
  if (!level) return null;

  const config = {
    LOW: { color: 'success', label: 'LOW RISK' },
    MEDIUM: { color: 'warning', label: 'MEDIUM RISK' },
    HIGH: { color: 'secondary', label: 'HIGH RISK' },
    CRITICAL: { color: 'error', label: 'CRITICAL RISK' },
  };

  const item = config[level] || { color: 'default', label: level };

  return (
    <Chip
      label={item.label}
      color={item.color}
      size={size}
      sx={{ fontWeight: 'bold', fontSize: '0.75rem' }}
    />
  );
}

export default RiskBadge;
