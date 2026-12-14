import React, { useState, useEffect } from 'react';
import {
  Typography,
  Paper,
  Box,
  TextField,
  Button,
  Grid,
  Alert,
  Divider,
} from '@mui/material';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/common/Loader';
import api from '../../services/api';

function Config() {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadConfig = async () => {
    try {
      const res = await api.get('/admin/config');
      setConfigs(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleUpdate = async (key, value) => {
    try {
      await api.put('/admin/config', { key, value });
      setMsg(`Config ${key} updated.`);
      loadConfig();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading admin parameters..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Platform Runtime Configuration
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Manage verification validity horizons, inspection thresholds, and deterministic audit parameters
      </Typography>

      {msg && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setMsg('')}>{msg}</Alert>}

      <Grid container spacing={3}>
        {configs.map((c) => (
          <Grid item xs={12} md={6} key={c.key}>
            <Paper elevation={1} sx={{ p: 3, borderRadius: 2 }}>
              <Typography variant="subtitle1" fontWeight="bold" color="primary.main">
                {c.key}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                {c.description}
              </Typography>
              <Box display="flex" gap={1}>
                <TextField
                  size="small"
                  fullWidth
                  defaultValue={c.value}
                  id={`input-${c.key}`}
                />
                <Button
                  variant="contained"
                  onClick={() => {
                    const val = document.getElementById(`input-${c.key}`).value;
                    handleUpdate(c.key, val);
                  }}
                >
                  Save
                </Button>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </DashboardLayout>
  );
}

export default Config;
