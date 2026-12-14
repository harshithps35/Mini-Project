import React, { useState, useEffect } from 'react';
import {
  Typography,
  Paper,
  Box,
  Button,
  List,
  Chip,
  Alert,
} from '@mui/material';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';

function Visits() {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadVisits = async () => {
    try {
      const res = await api.get('/seller/site-visits');
      setVisits(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVisits();
  }, []);

  const handleAction = async (visitId, action) => {
    try {
      await api.put(`/seller/site-visits/${visitId}/${action}`);
      setMsg(`Site visit request ${action}ed.`);
      loadVisits();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading site visit requests..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Site Visit Requests
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Manage scheduled in-person visit appointments requested by verified buyers
      </Typography>

      {msg && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setMsg('')}>{msg}</Alert>}

      {visits.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <Typography variant="body1" color="text.secondary">
            No site visit appointments requested yet.
          </Typography>
        </Paper>
      ) : (
        <List>
          {visits.map((v) => (
            <Paper key={v.id} sx={{ p: 3, mb: 2, borderRadius: 2 }} elevation={1}>
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {v.property?.title} ({v.property?.propertyCode})
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Requested by: <strong>{v.buyer?.fullName}</strong> ({v.buyer?.phone})
                  </Typography>
                  <Typography variant="caption" color="primary.main" fontWeight="bold" display="block">
                    Preferred Date: {formatDate(v.preferredDate)}
                  </Typography>
                  {v.message && (
                    <Typography variant="caption" color="text.secondary">
                      Note: "{v.message}"
                    </Typography>
                  )}
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <Chip
                    label={v.status}
                    color={v.status === 'CONFIRMED' ? 'success' : v.status === 'DECLINED' ? 'error' : 'warning'}
                    size="small"
                  />
                  {v.status === 'REQUESTED' && (
                    <>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        onClick={() => handleAction(v.id, 'confirm')}
                      >
                        Confirm
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => handleAction(v.id, 'decline')}
                      >
                        Decline
                      </Button>
                    </>
                  )}
                </Box>
              </Box>
            </Paper>
          ))}
        </List>
      )}
    </DashboardLayout>
  );
}

export default Visits;
