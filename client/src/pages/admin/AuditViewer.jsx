import React, { useState, useEffect } from 'react';
import {
  Typography,
  Paper,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import SecurityIcon from '@mui/icons-material/Security';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatDateTime } from '../../utils/formatters';

function AuditViewer() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      try {
        const res = await api.get('/audit');
        setLogs(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, []);

  if (loading) return <DashboardLayout><Loader message="Loading cryptographic audit trail..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight="bold">
            Immutable Audit Trail
          </Typography>
          <Typography variant="body2" color="text.secondary">
            SHA-256 hash-chained state change records across all platform entities
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/admin/chain-verify"
          variant="contained"
          color="secondary"
          startIcon={<SecurityIcon />}
        >
          Verify Chain Integrity
        </Button>
      </Box>

      <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small">
            <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
              <TableRow>
                <TableCell>Timestamp</TableCell>
                <TableCell>Action</TableCell>
                <TableCell>Entity</TableCell>
                <TableCell>Actor</TableCell>
                <TableCell>Previous Hash</TableCell>
                <TableCell>Entry Hash (SHA-256)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {logs.map((l) => (
                <TableRow key={l.id} hover>
                  <TableCell>{formatDateTime(l.createdAt)}</TableCell>
                  <TableCell>
                    <Chip label={l.action} size="small" color="primary" sx={{ fontWeight: 600, fontSize: '0.7rem' }} />
                  </TableCell>
                  <TableCell>
                    {l.entityType}:{l.entityId?.substring(0, 8)}...
                  </TableCell>
                  <TableCell>{l.user?.fullName || 'SYSTEM'}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'text.secondary' }}>
                    {l.prevHash?.substring(0, 12)}...
                  </TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'success.main', fontWeight: 'bold' }}>
                    {l.hash?.substring(0, 12)}...
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </DashboardLayout>
  );
}

export default AuditViewer;
