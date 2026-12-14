import React from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Chip,
  Alert,
} from '@mui/material';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import SchoolIcon from '@mui/icons-material/School';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import LocalPharmacyIcon from '@mui/icons-material/LocalPharmacy';
import LocalPoliceIcon from '@mui/icons-material/LocalPolice';
import PlaceIcon from '@mui/icons-material/Place';

function getCategoryIcon(cat) {
  switch (cat) {
    case 'HOSPITAL':
    case 'CLINIC':
      return <LocalHospitalIcon color="error" />;
    case 'SCHOOL':
    case 'COLLEGE':
      return <SchoolIcon color="primary" />;
    case 'MARKET':
    case 'SUPERMARKET':
      return <ShoppingCartIcon color="success" />;
    case 'BUS_STOP':
    case 'RAILWAY_STATION':
      return <DirectionsBusIcon color="secondary" />;
    case 'BANK_ATM':
      return <AccountBalanceIcon color="action" />;
    case 'PHARMACY':
      return <LocalPharmacyIcon color="error" />;
    case 'POLICE_STATION':
      return <LocalPoliceIcon color="info" />;
    default:
      return <PlaceIcon color="action" />;
  }
}

function NearbyFacilitiesPanel({ facilities = [] }) {
  return (
    <Box>
      <Alert severity="info" sx={{ mb: 2 }}>
        <strong>Straight-Line Distance Disclaimer:</strong> Distances shown are radial straight-line measurements from the plot coordinates. Real road commute time may vary based on terrain and traffic. Source: OpenStreetMap contributors.
      </Alert>

      {facilities.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No nearby facilities cached yet.
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {facilities.map((fac) => (
            <Grid item xs={12} sm={6} md={4} key={fac.id || fac.sourceId}>
              <Card variant="outlined" sx={{ borderRadius: 2 }}>
                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                  <Box display="flex" alignItems="center" gap={1.5}>
                    {getCategoryIcon(fac.category)}
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="subtitle2" fontWeight="bold" noWrap>
                        {fac.name}
                      </Typography>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mt={0.5}>
                        <Chip
                          label={fac.category.replace(/_/g, ' ')}
                          size="small"
                          sx={{ fontSize: '0.65rem' }}
                        />
                        <Typography variant="caption" fontWeight="bold" color="primary.main">
                          {fac.distanceM >= 1000
                            ? `${(fac.distanceM / 1000).toFixed(1)} km`
                            : `${fac.distanceM} m`}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}

export default NearbyFacilitiesPanel;
