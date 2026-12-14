import React, { useState, useEffect } from 'react';
import {
  Typography,
  Grid,
  Paper,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ListAltIcon from '@mui/icons-material/ListAlt';
import DashboardLayout from '../../components/layout/DashboardLayout';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatCurrency, formatArea, formatDate } from '../../utils/formatters';

function SellerDashboard() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const res = await api.get('/properties/mine');
        setProperties(res.data.data || []);
      } catch (err) {
        console.error('Failed to load seller listings', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) return <DashboardLayout><Loader message="Loading seller dashboard..." /></DashboardLayout>;

  const total = properties.length;
  const verified = properties.filter((p) => p.status === 'VERIFIED').length;
  const inReview = properties.filter((p) => ['UNDER_REVIEW', 'AUTO_SCREENING', 'INSPECTION_SCHEDULED'].includes(p.status)).length;
  const drafts = properties.filter((p) => p.status === 'DRAFT').length;

  return (
    <DashboardLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight="bold">
            Seller Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your land parcels and track verification lifecycle
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/seller/add"
          variant="contained"
          color="primary"
          startIcon={<AddCircleOutlineIcon />}
        >
          Add New Plot
        </Button>
      </Box>

      {/* Metrics */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" fontWeight="bold">
              TOTAL LISTINGS
            </Typography>
            <Typography variant="h4" fontWeight="bold" sx={{ mt: 0.5 }}>
              {total}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2 }}>
            <Typography variant="caption" color="success.main" fontWeight="bold">
              VERIFIED (PUBLIC)
            </Typography>
            <Typography variant="h4" fontWeight="bold" color="success.main" sx={{ mt: 0.5 }}>
              {verified}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2 }}>
            <Typography variant="caption" color="warning.main" fontWeight="bold">
              UNDER VERIFICATION
            </Typography>
            <Typography variant="h4" fontWeight="bold" color="warning.main" sx={{ mt: 0.5 }}>
              {inReview}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" fontWeight="bold">
              DRAFTS / PENDING
            </Typography>
            <Typography variant="h4" fontWeight="bold" sx={{ mt: 0.5 }}>
              {drafts}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Recent Properties Table */}
      <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Box p={2.5} display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" fontWeight="bold">
            Recent Land Listings
          </Typography>
          <Button component={RouterLink} to="/seller/listings" size="small" endIcon={<ListAltIcon />}>
            View All
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
              <TableRow>
                <TableCell>Property Code</TableCell>
                <TableCell>Title & Location</TableCell>
                <TableCell>Area</TableCell>
                <TableCell>Price</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {properties.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No listings found. Click "Add New Plot" to get started.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                properties.slice(0, 5).map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ fontWeight: 'bold' }}>{p.propertyCode}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="600">
                        {p.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {p.taluk?.name}, {p.district?.name}
                      </Typography>
                    </TableCell>
                    <TableCell>{formatArea(p.areaEntered, p.areaUnit)}</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', color: 'secondary.main' }}>
                      {formatCurrency(p.listingPrice)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    <TableCell>{formatDate(p.createdAt)}</TableCell>
                    <TableCell align="right">
                      {p.status === 'DRAFT' ? (
                        <Button
                          component={RouterLink}
                          to={`/seller/listings`}
                          size="small"
                          variant="contained"
                          color="primary"
                        >
                          Submit
                        </Button>
                      ) : (
                        <Button
                          component={RouterLink}
                          to={`/buyer/property/${p.id}`}
                          size="small"
                          variant="outlined"
                        >
                          View
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </DashboardLayout>
  );
}

export default SellerDashboard;
