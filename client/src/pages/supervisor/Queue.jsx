import React, { useState, useEffect } from 'react';
import {
  Typography,
  Paper,
  Box,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import RiskBadge from '../../components/property/RiskBadge';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatCurrency, formatArea } from '../../utils/formatters';

function Queue() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRisk, setFilterRisk] = useState('ALL');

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

  if (loading) return <DashboardLayout><Loader message="Loading verification queue..." /></DashboardLayout>;

  const filteredQueue = queue.filter((p) => {
    if (filterRisk !== 'ALL' && p.riskLevel !== filterRisk) return false;
    return true;
  });

  return (
    <DashboardLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight="bold">
            Verification Queue
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Prioritized by categorical risk band (CRITICAL → HIGH → MEDIUM → LOW)
          </Typography>
        </Box>
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Filter by Risk</InputLabel>
          <Select
            value={filterRisk}
            label="Filter by Risk"
            onChange={(e) => setFilterRisk(e.target.value)}
          >
            <MenuItem value="ALL">All Risk Levels</MenuItem>
            <MenuItem value="CRITICAL">Critical Risk</MenuItem>
            <MenuItem value="HIGH">High Risk</MenuItem>
            <MenuItem value="MEDIUM">Medium Risk</MenuItem>
            <MenuItem value="LOW">Low Risk</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
              <TableRow>
                <TableCell>Risk Band</TableCell>
                <TableCell>Property Code</TableCell>
                <TableCell>Title & Location</TableCell>
                <TableCell>Type & Jurisdiction</TableCell>
                <TableCell>Area</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Inspection Req.</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredQueue.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography variant="body2" color="text.secondary">
                      No matching properties found.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredQueue.map((p) => (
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
                        {p.taluk?.name}, {p.district?.name}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{p.propertyType.replace(/_/g, ' ')}</Typography>
                      <Typography variant="caption" color="text.secondary">{p.jurisdiction}</Typography>
                    </TableCell>
                    <TableCell>{formatArea(p.areaEntered, p.areaUnit)}</TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    <TableCell>
                      {p.inspectionRequired ? (
                        <Typography variant="caption" color="error.main" fontWeight="bold">
                          Yes (Mandatory)
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          Optional
                        </Typography>
                      )}
                    </TableCell>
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

export default Queue;
