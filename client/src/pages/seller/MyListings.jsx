import React, { useState, useEffect } from 'react';
import {
  Typography,
  Grid,
  Box,
  Button,
  Card,
  CardContent,
  CardMedia,
  CardActions,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatCurrency, formatArea, formatDate } from '../../utils/formatters';
import { getPropertyImageUrl, handleImageError } from '../../utils/imageHelper';

function MyListings() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [withdrawDialog, setWithdrawDialog] = useState({ open: false, propertyId: null, reason: '' });
  const [actionMsg, setActionMsg] = useState('');

  const loadListings = async () => {
    try {
      const res = await api.get('/properties/mine');
      setProperties(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  const handleSubmitForVerification = async (id) => {
    try {
      await api.post(`/properties/${id}/submit`);
      setActionMsg('Property successfully submitted for verification!');
      loadListings();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleWithdraw = async () => {
    try {
      await api.post(`/properties/${withdrawDialog.propertyId}/withdraw`, {
        reason: withdrawDialog.reason,
      });
      setWithdrawDialog({ open: false, propertyId: null, reason: '' });
      setActionMsg('Property listing withdrawn.');
      loadListings();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading your listings..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4" fontWeight="bold">
            My Land Listings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your land parcels and submit them for supervisor review
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/seller/add"
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
        >
          Add New Plot
        </Button>
      </Box>

      {actionMsg && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setActionMsg('')}>{actionMsg}</Alert>}

      {properties.length === 0 ? (
        <Box textAlign="center" py={8}>
          <Typography variant="h6" color="text.secondary">
            No properties listed yet.
          </Typography>
          <Button component={RouterLink} to="/seller/add" variant="contained" sx={{ mt: 2 }}>
            Create Your First Listing
          </Button>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {properties.map((p) => {
            const rawImg = p.images && p.images.length > 0 ? p.images[0].imageUrl : null;
            const displayImg = getPropertyImageUrl(rawImg, p.propertyType);

            return (
              <Grid item xs={12} sm={6} md={4} key={p.id}>
                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 3 }}>
                  <CardMedia
                    component="img"
                    height="180"
                    image={displayImg}
                    alt={p.title}
                    onError={(e) => handleImageError(e, p.propertyType)}
                  />
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                      <Chip label={p.propertyCode} size="small" sx={{ fontWeight: 'bold' }} />
                      <StatusBadge status={p.status} />
                    </Box>
                    <Typography variant="h6" fontWeight="bold" noWrap>
                      {p.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {p.village ? `${p.village}, ` : ''}{p.taluk?.name}, {p.district?.name}
                    </Typography>

                    <Box display="flex" justifyContent="space-between" mt={2} pt={1} borderTop="1px solid #f0f0f0">
                      <Typography variant="body2" fontWeight="500">
                        {formatArea(p.areaEntered, p.areaUnit)}
                      </Typography>
                      <Typography variant="body1" fontWeight="bold" color="secondary.main">
                        {formatCurrency(p.listingPrice)}
                      </Typography>
                    </Box>
                  </CardContent>

                  <CardActions sx={{ p: 2, pt: 0, justifyContent: 'space-between' }}>
                    {p.status === 'DRAFT' && (
                      <Button
                        size="small"
                        variant="contained"
                        color="primary"
                        onClick={() => handleSubmitForVerification(p.id)}
                      >
                        Submit Review
                      </Button>
                    )}
                    {p.status === 'VERIFIED' && (
                      <Button
                        component={RouterLink}
                        to={`/buyer/property/${p.id}`}
                        size="small"
                        color="success"
                        variant="outlined"
                      >
                        View Passport
                      </Button>
                    )}
                    {['DRAFT', 'CORRECTION_REQUIRED', 'VERIFIED'].includes(p.status) && (
                      <Button
                        size="small"
                        color="error"
                        onClick={() => setWithdrawDialog({ open: true, propertyId: p.id, reason: '' })}
                      >
                        Withdraw
                      </Button>
                    )}
                  </CardActions>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Withdraw Modal */}
      <Dialog
        open={withdrawDialog.open}
        onClose={() => setWithdrawDialog({ open: false, propertyId: null, reason: '' })}
      >
        <DialogTitle>Withdraw Listing</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" paragraph>
            Withdrawing this property will hide it from the marketplace and stop ongoing verification workflows.
          </Typography>
          <TextField
            label="Reason for withdrawal"
            fullWidth
            required
            multiline
            rows={2}
            value={withdrawDialog.reason}
            onChange={(e) => setWithdrawDialog({ ...withdrawDialog, reason: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWithdrawDialog({ open: false, propertyId: null, reason: '' })}>
            Cancel
          </Button>
          <Button color="error" variant="contained" onClick={handleWithdraw}>
            Confirm Withdrawal
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default MyListings;
