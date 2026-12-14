import React from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Divider,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Chip,
  Paper,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import QRCode from 'qrcode.react';
import { formatDate } from '../../utils/formatters';

function TrustPassportView({ passport, property }) {
  if (!passport) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center', bgcolor: 'background.paper' }}>
        <Typography variant="body1" color="text.secondary">
          No Trust Passport generated yet. Verification is currently in progress.
        </Typography>
      </Paper>
    );
  }

  const latestVersion = passport.versions && passport.versions.length > 0
    ? passport.versions[0]
    : null;

  const coverage = latestVersion?.coverage || {};
  const freshness = latestVersion?.freshnessBreakdown || {};
  const notCovered = latestVersion?.notCovered || [
    'Legal title or the full chain of ownership',
    'Court litigation or pending-case search',
    'Boundary survey by a licensed surveyor',
    'Encumbrances after the submitted EC date',
    'Tax or dues accrued after submitted receipts',
    'Future acquisition, land-use or zoning changes',
  ];

  const qrUrl = `${window.location.origin}/public/passport/${passport.qrToken}`;

  const renderFreshnessChip = (val) => {
    switch (val) {
      case 'CURRENT':
        return <Chip label="🟢 CURRENT" size="small" color="success" sx={{ fontWeight: 700 }} />;
      case 'AGING':
        return <Chip label="🟡 AGING" size="small" color="warning" sx={{ fontWeight: 700 }} />;
      case 'RE_VERIFICATION_DUE':
        return <Chip label="🟠 DUE FOR RE-CHECK" size="small" color="secondary" sx={{ fontWeight: 700 }} />;
      default:
        return <Chip label={val || 'PENDING'} size="small" />;
    }
  };

  return (
    <Card elevation={3} sx={{ borderRadius: 3, border: '2px solid', borderColor: 'primary.main', overflow: 'hidden' }}>
      {/* Passport Header Banner */}
      <Box sx={{ bgcolor: 'primary.main', color: 'white', p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <VerifiedUserIcon sx={{ fontSize: 40, color: 'secondary.light' }} />
            <Box>
              <Typography variant="overline" letterSpacing={1.5} sx={{ opacity: 0.9 }}>
                GOVERNMENT OF KARNATAKA ECOSYSTEM ALIGNED
              </Typography>
              <Typography variant="h5" fontWeight="bold">
                LAND TRUST PASSPORT
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                Property ID: <strong>{property?.propertyCode}</strong> • Version {passport.currentVersion}
              </Typography>
            </Box>
          </Box>
          <Box textAlign={{ xs: 'left', sm: 'right' }}>
            <Chip
              label={passport.status.replace(/_/g, ' ')}
              color="secondary"
              sx={{ fontWeight: 'bold', fontSize: '0.85rem' }}
            />
            <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.8 }}>
              Valid until: {formatDate(latestVersion?.expiresAt)}
            </Typography>
          </Box>
        </Box>
      </Box>

      <CardContent sx={{ p: 3 }}>
        {/* Verification Coverage */}
        <Typography variant="subtitle1" fontWeight="bold" color="primary.main" gutterBottom>
          1. VERIFICATION COVERAGE (Evidence Checked)
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[
            { label: 'Seller identity & KYC checked', value: coverage.sellerIdentityChecked },
            { label: 'Mandatory title documents reviewed by supervisor', value: coverage.requiredDocumentsReviewed },
            { label: 'Document abstracts cross-checked with listing', value: coverage.documentFieldsCrossChecked },
            { label: 'Location coordinates verified against taluk jurisdiction', value: coverage.locationPinChecked },
            { label: 'Physical on-ground site inspection completed', value: coverage.sitePhysicallyInspected },
          ].map((item, idx) => (
            <Grid item xs={12} sm={6} key={idx}>
              <Box display="flex" alignItems="center" gap={1}>
                {item.value ? (
                  <CheckCircleIcon color="success" fontSize="small" />
                ) : (
                  <CancelIcon color="disabled" fontSize="small" />
                )}
                <Typography variant="body2" fontWeight={item.value ? 600 : 400}>
                  {item.label}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>

        <Divider sx={{ my: 2 }} />

        {/* Evidence Freshness Breakdown */}
        <Typography variant="subtitle1" fontWeight="bold" color="primary.main" gutterBottom>
          2. EVIDENCE FRESHNESS STATUS
        </Typography>
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={4}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                Title & Encumbrance Records
              </Typography>
              <Box sx={{ mt: 1 }}>{renderFreshnessChip(freshness.legalDocuments)}</Box>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                On-Ground Site Inspection
              </Typography>
              <Box sx={{ mt: 1 }}>{renderFreshnessChip(freshness.physicalInspection)}</Box>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={4}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                Nearby Facilities (OSM)
              </Typography>
              <Box sx={{ mt: 1 }}>{renderFreshnessChip(freshness.nearbyFacilities)}</Box>
            </Paper>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        {/* NOT COVERED Section (Explicit transparency per plan §20) */}
        <Typography variant="subtitle1" fontWeight="bold" color="error.main" gutterBottom display="flex" alignItems="center" gap={1}>
          <InfoOutlinedIcon fontSize="small" />
          3. WHAT IS NOT COVERED (Statutory Disclosures)
        </Typography>
        <Box sx={{ bgcolor: 'rgba(211, 47, 47, 0.04)', p: 2, borderRadius: 2, mb: 3 }}>
          <Grid container spacing={1}>
            {notCovered.map((item, idx) => (
              <Grid item xs={12} sm={6} key={idx}>
                <Typography variant="caption" color="text.secondary" display="block">
                  • {item}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Box>

        <Divider sx={{ my: 2 }} />

        {/* QR Code and Live Verification Link */}
        <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={3}>
          <Box>
            <Typography variant="subtitle2" fontWeight="bold">
              Scan to Verify Live Standing
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ maxWidth: 360, mt: 0.5 }}>
              Scan this cryptographic QR token or share the public link to verify real-time status, suspension checks, and event timeline without logging in.
            </Typography>
          </Box>
          <Box p={1} bgcolor="white" borderRadius={2} border="1px solid #e0e0e0">
            <QRCode value={qrUrl} size={90} level="M" />
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}

export default TrustPassportView;
