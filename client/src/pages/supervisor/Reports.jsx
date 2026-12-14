import React, { useState, useEffect } from 'react';
import {
  Typography,
  Paper,
  Box,
  Button,
  List,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControlLabel,
  Checkbox,
  Alert,
} from '@mui/material';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';

function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolveDialog, setResolveDialog] = useState({ open: false, reportId: null, resolution: '', substantiated: false });
  const [msg, setMsg] = useState('');

  const loadReports = async () => {
    try {
      const res = await api.get('/supervisor/reports');
      setReports(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleTriage = async (reportId, action) => {
    try {
      await api.put(`/supervisor/reports/${reportId}/triage`, {
        action,
        notes: action === 'INVESTIGATE' ? 'Investigation opened by supervisor' : 'Dismissed as unfounded',
      });
      setMsg(`Report triaged: ${action}`);
      loadReports();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleResolve = async () => {
    try {
      await api.put(`/supervisor/reports/${resolveDialog.reportId}/resolve`, {
        resolution: resolveDialog.resolution,
        substantiated: resolveDialog.substantiated,
        status: resolveDialog.substantiated ? 'RESOLVED_CORRECTED' : 'RESOLVED_NO_ACTION',
      });
      setResolveDialog({ open: false, reportId: null, resolution: '', substantiated: false });
      setMsg('Report resolved successfully.');
      loadReports();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading buyer reports..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Buyer Reports & Integrity Queue
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Investigate user-flagged discrepancies regarding location, boundary mismatch, or misleading details.
      </Typography>

      {msg && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setMsg('')}>{msg}</Alert>}

      {reports.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <Typography variant="body1" color="text.secondary">
            No active buyer reports filed.
          </Typography>
        </Paper>
      ) : (
        <List>
          {reports.map((r) => (
            <Paper key={r.id} sx={{ p: 3, mb: 3, borderRadius: 2 }} elevation={1}>
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {r.property?.title} ({r.property?.propertyCode})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Reported by: {r.reporter?.fullName} • {formatDate(r.createdAt)}
                  </Typography>
                </Box>
                <Box display="flex" gap={1}>
                  <Chip
                    label={r.reportType.replace(/_/g, ' ')}
                    color="error"
                    size="small"
                  />
                  <Chip
                    label={r.status.replace(/_/g, ' ')}
                    color={r.status.startsWith('RESOLVED') ? 'success' : 'warning'}
                    size="small"
                  />
                </Box>
              </Box>

              <Box my={2} p={2} bgcolor="rgba(0,0,0,0.02)" borderRadius={2}>
                <Typography variant="body2" fontWeight="bold">Buyer Description:</Typography>
                <Typography variant="body2">{r.description}</Typography>
              </Box>

              {r.sellerResponse && (
                <Box my={2} p={2} bgcolor="background.default" borderRadius={2} borderLeft="3px solid #1B5E20">
                  <Typography variant="caption" color="primary.main" fontWeight="bold">Seller Response:</Typography>
                  <Typography variant="body2">{r.sellerResponse}</Typography>
                </Box>
              )}

              {/* Action buttons */}
              <Box display="flex" gap={1} mt={2}>
                {r.status === 'SUBMITTED' && (
                  <>
                    <Button
                      size="small"
                      variant="contained"
                      color="primary"
                      onClick={() => handleTriage(r.id, 'INVESTIGATE')}
                    >
                      Open Investigation
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      color="inherit"
                      onClick={() => handleTriage(r.id, 'DISMISS')}
                    >
                      Dismiss Report
                    </Button>
                  </>
                )}
                {r.status === 'UNDER_INVESTIGATION' && (
                  <Button
                    size="small"
                    variant="contained"
                    color="secondary"
                    onClick={() => setResolveDialog({ open: true, reportId: r.id, resolution: '', substantiated: true })}
                  >
                    Resolve Report
                  </Button>
                )}
              </Box>
            </Paper>
          ))}
        </List>
      )}

      {/* Resolution Dialog */}
      <Dialog
        open={resolveDialog.open}
        onClose={() => setResolveDialog({ open: false, reportId: null, resolution: '', substantiated: false })}
      >
        <DialogTitle>Resolve Buyer Report</DialogTitle>
        <DialogContent>
          <TextField
            label="Supervisor Resolution Findings"
            multiline
            rows={3}
            fullWidth
            required
            sx={{ mt: 1, mb: 2 }}
            value={resolveDialog.resolution}
            onChange={(e) => setResolveDialog({ ...resolveDialog, resolution: e.target.value })}
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={resolveDialog.substantiated}
                onChange={(e) => setResolveDialog({ ...resolveDialog, substantiated: e.target.checked })}
              />
            }
            label="Report is Substantiated (genuine discrepancy confirmed)"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResolveDialog({ open: false, reportId: null, resolution: '', substantiated: false })}>
            Cancel
          </Button>
          <Button variant="contained" color="primary" onClick={handleResolve}>
            Submit Resolution
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
}

export default Reports;
