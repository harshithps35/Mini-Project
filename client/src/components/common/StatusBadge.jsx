import React from 'react';
import { Chip } from '@mui/material';

export function StatusBadge({ status }) {
  if (!status) return null;

  const colorMap = {
    DRAFT: 'default',
    SUBMITTED: 'info',
    AUTO_SCREENING: 'info',
    UNDER_REVIEW: 'warning',
    CORRECTION_REQUIRED: 'secondary',
    INSPECTION_SCHEDULED: 'warning',
    INSPECTION_IN_PROGRESS: 'warning',
    VERIFIED: 'success',
    SUSPENDED: 'error',
    EXPIRED: 'default',
    REJECTED: 'error',
    WITHDRAWN: 'default',
    SOLD: 'default',
  };

  const label = status.replace(/_/g, ' ');

  return (
    <Chip
      label={label}
      color={colorMap[status] || 'default'}
      size="small"
      sx={{ fontWeight: 600, fontSize: '0.75rem' }}
    />
  );
}

export default StatusBadge;
