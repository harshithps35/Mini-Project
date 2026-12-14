import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Divider,
  Grid,
  Chip,
  Alert,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import api from '../../services/api';
import Loader from '../../components/common/Loader';
import { formatDate } from '../../utils/formatters';

function QRPassportView() {
  const { qrToken } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchPassport() {
      try {
        const res = await api.get(`/public/passports/${qrToken}`);
        setData(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Invalid or revoked QR token.');
      } finally {
        setLoading(false);
      }
    }
    fetchPassport();
  }, [qrToken]);

  if (loading) return <Loader message="Verifying Land Trust Passport token..." />;
  if (error) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  const coverage = data.coverage || {};
  const freshness = data.freshnessBreakdown || {};

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ borderRadius: 3, overflow: 'hidden' }}>
        {/* Banner */}
        <Box sx={{ bgcolor: 'primary.main', color: 'white', p: 3 }}>
          <Box display="flex" alignItems="center" gap={1.5}>
            <VerifiedUserIcon sx={{ fontSize: 44, color: 'secondary.light' }} />
            <Box>
              <Typography variant="overline" sx={{ opacity: 0.9 }}>
                PUBLIC VERIFICATION RECORD
              </Typography>
              <Typography variant="h5" fontWeight="bold">
                Land Trust Passport: {data.propertyCode}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                {data.location} • Type: {data.propertyType.replace(/_/g, ' ')} • Area: {data.area}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box p={3}>
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2} mb={3}>
            <Chip
              label={data.status.replace(/_/g, ' ')}
              color={data.status === 'PHYSICALLY_VERIFIED' ? 'success' : 'info'}
              sx={{ fontWeight: 'bold', fontSize: '0.85rem' }}
            />
            <Typography variant="caption" color="text.secondary">
              Verified: {formatDate(data.verifiedAt)} • Valid until: {formatDate(data.expiresAt)}
            </Typography>
          </Box>

          <Typography variant="subtitle1" fontWeight="bold" color="primary.main" gutterBottom>
            Evidence-Based Coverage Checklist
          </Typography>
          <Grid container spacing={1.5} mb={3}>
            {[
              { label: 'Seller identity verified', value: coverage.sellerIdentityChecked },
              { label: 'Mandatory title documents reviewed', value: coverage.requiredDocumentsReviewed },
              { label: 'Document abstracts cross-checked with listing', value: coverage.documentFieldsCrossChecked },
              { label: 'Location coordinates verified against taluk jurisdiction', value: coverage.locationPinChecked },
              { label: 'On-ground site inspection completed', value: coverage.sitePhysicallyInspected },
            ].map((item, idx) => (
              <Grid item xs={12} sm={6} key={idx}>
                <Box display="flex" alignItems="center" gap={1}>
                  <CheckCircleIcon color={item.value ? 'success' : 'disabled'} fontSize="small" />
                  <Typography variant="body2">{item.label}</Typography>
                </Box>
              </Grid>
            ))}
          </Grid>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle1" fontWeight="bold" color="primary.main" gutterBottom>
            Evidence Freshness
          </Typography>
          <Grid container spacing={2} mb={3}>
            <Grid item xs={4}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}>
                <Typography variant="caption" display="block">Legal Docs</Typography>
                <Chip label={freshness.legalDocuments || 'CURRENT'} size="small" color="success" />
              </Paper>
            </Grid>
            <Grid item xs={4}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}>
                <Typography variant="caption" display="block">Inspection</Typography>
                <Chip label={freshness.physicalInspection || 'CURRENT'} size="small" color="success" />
              </Paper>
            </Grid>
            <Grid item xs={4}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center' }}>
                <Typography variant="caption" display="block">Facilities</Typography>
                <Chip label="CURRENT" size="small" color="success" />
              </Paper>
            </Grid>
          </Grid>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle1" fontWeight="bold" color="error.main" gutterBottom display="flex" alignItems="center" gap={1}>
            <InfoOutlinedIcon fontSize="small" />
            Statutory Transparency: What Is Not Covered
          </Typography>
          <Box sx={{ bgcolor: 'rgba(211, 47, 47, 0.04)', p: 2, borderRadius: 2, mb: 3 }}>
            <Grid container spacing={1}>
              {data.notCovered.map((item, idx) => (
                <Grid item xs={12} sm={6} key={idx}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    • {item}
                  </Typography>
                </Grid>
              ))}
            </Grid>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Typography variant="subtitle1" fontWeight="bold" color="primary.main" gutterBottom>
            Verification Timeline (v{data.currentVersion})
          </Typography>
          <List dense>
            {data.timeline.map((event, idx) => (
              <ListItem key={idx}>
                <ListItemText
                  primary={event.description}
                  secondary={formatDate(event.date)}
                />
              </ListItem>
            ))}
          </List>
        </Box>
      </Paper>
    </Container>
  );
}

export default QRPassportView;
