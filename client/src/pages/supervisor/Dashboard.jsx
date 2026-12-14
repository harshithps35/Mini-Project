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
import VerifiedIcon from '@mui/icons-material/Verified';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DashboardLayout from '../../components/layout/DashboardLayout';
import RiskBadge from '../../components/property/RiskBadge';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatCurrency, formatArea, formatDate } from '../../utils/formatters';

function SupervisorDashboard() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadQueue() {
      try {
        const res = await api.get('/verification/queue');
        setQueue(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadQueue();
  }, []);

  if (loading) return <DashboardLayout><Loader message="Loading supervisor dashboard..." /></DashboardLayout>;

  const criticalCount = queue.filter((p) => p.riskLevel === 'CRITICAL').length;
  const highCount = queue.filter((p) => p.riskLevel === 'HIGH').length;
  const mediumCount = queue.filter((p) => p.riskLevel === 'MEDIUM').length;
  const lowCount = queue.filter((p) => p.riskLevel === 'LOW').length;

  return (
    <DashboardLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight="bold">
            Supervisor Verification Hub
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Categorical risk-prioritized verification queue and on-ground inspection assignments
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/supervisor/queue"
          variant="contained"
          color="primary"
          startIcon={<AssignmentIcon />}
        >
          Open Full Queue
        </Button>
      </Box>

      {/* Risk Distribution Cards */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2, borderLeft: '4px solid #C62828' }}>
            <Typography variant="caption" color="error.main" fontWeight="bold">
              CRITICAL RISK
            </Typography>
            <Typography variant="h4" fontWeight="bold" sx={{ mt: 0.5 }}>
              {criticalCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Senior Supervisor sign-off required
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2, borderLeft: '4px solid #E65100' }}>
            <Typography variant="caption" color="secondary.main" fontWeight="bold">
              HIGH RISK
            </Typography>
            <Typography variant="h4" fontWeight="bold" sx={{ mt: 0.5 }}>
              {highCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Mandatory physical inspection
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2, borderLeft: '4px solid #F9A825' }}>
            <Typography variant="caption" color="warning.main" fontWeight="bold">
              MEDIUM RISK
            </Typography>
            <Typography variant="h4" fontWeight="bold" sx={{ mt: 0.5 }}>
              {mediumCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Enhanced abstract cross-check
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} md={3}>
          <Paper elevation={1} sx={{ p: 2.5, borderRadius: 2, borderLeft: '4px solid #2E7D32' }}>
            <Typography variant="caption" color="success.main" fontWeight="bold">
              LOW RISK
            </Typography>
            <Typography variant="h4" fontWeight="bold" sx={{ mt: 0.5 }}>
              {lowCount}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Standard review flow
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Queue Preview */}
      <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <Box p={2.5} display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="h6" fontWeight="bold">
            High Priority Properties in Queue
          </Typography>
          <Button component={RouterLink} to="/supervisor/queue" size="small">
            View All ({queue.length})
          </Button>
        </Box>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
              <TableRow>
                <TableCell>Risk Band</TableCell>
                <TableCell>Property Code</TableCell>
                <TableCell>Title & Jurisdiction</TableCell>
                <TableCell>Area</TableCell>
                <TableCell>Seller</TableCell>
                <TableCell>Cycle</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {queue.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No properties pending review. Queue is clear!
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                queue.slice(0, 5).map((p) => (
                  <TableRow key={p.id} hover>
                    <TableCell>
                      <RiskBadge level={p.riskLevel} />
                    </TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>{p.propertyCode}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="600">
                        {p.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {p.taluk?.name}, {p.district?.name} • {p.jurisdiction}
                      </Typography>
                    </TableCell>
                    <TableCell>{formatArea(p.areaEntered, p.areaUnit)}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{p.seller?.fullName}</Typography>
                      <Typography variant="caption" color="text.secondary">KYC: {p.seller?.kycStatus}</Typography>
                    </TableCell>
                    <TableCell>Cycle {p.currentCycle}</TableCell>
                    <TableCell align="right">
                      <Button
                        component={RouterLink}
                        to={`/supervisor/review/${p.id}`}
                        variant="contained"
                        size="small"
                        color="primary"
                      >
                        Review
                      </Button>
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

export default SupervisorDashboard;
