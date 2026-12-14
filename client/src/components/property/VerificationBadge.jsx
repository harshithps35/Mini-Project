import React from 'react';
import { Chip, Tooltip } from '@mui/material';
import VerifiedIcon from '@mui/icons-material/Verified';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';

function VerificationBadge({ status, passportStatus, size = 'small' }) {
  if (passportStatus === 'PHYSICALLY_VERIFIED' || status === 'VERIFIED') {
    return (
      <Tooltip title="Physically Verified: Title, documents, GIS pin, and on-ground inspection confirmed by supervisor">
        <Chip
          icon={<VerifiedIcon />}
          label="Physically Verified"
          color="success"
          size={size}
          sx={{ fontWeight: 700 }}
        />
      </Tooltip>
    );
  }

  if (passportStatus === 'DIGITALLY_VERIFIED') {
    return (
      <Tooltip title="Digitally Verified: Seller identity, title documents, and location cross-checked">
        <Chip
          icon={<CheckCircleOutlineIcon />}
          label="Digitally Verified"
          color="info"
          size={size}
          sx={{ fontWeight: 600 }}
        />
      </Tooltip>
    );
  }

  return (
    <Chip
      icon={<HourglassEmptyIcon />}
      label="Verification Pending"
      color="default"
      size={size}
      variant="outlined"
      sx={{ fontWeight: 500 }}
    />
  );
}

export default VerificationBadge;
