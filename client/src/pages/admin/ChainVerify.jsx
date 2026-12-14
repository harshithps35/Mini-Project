import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import SecurityIcon from '@mui/icons-material/Security';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';

function ChainVerify() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runVerification = async () => {
    setLoading(true);
    try {
      const res = await api.get('/audit/verify-chain');
      setResult(res.data.data);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runVerification();
  }, []);

  return (
    <DashboardLayout>
      <Container maxWidth="md">
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Cryptographic Hash-Chain Verification
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Recomputes SHA-256 signatures from genesis to head to detect any tampering or out-of-band database mutations.
        </Typography>

        <Paper elevation={2} sx={{ p: 4, borderRadius: 3, textAlign: 'center', mb: 4 }}>
          <SecurityIcon sx={{ fontSize: 72, color: 'primary.main', mb: 2 }} />

          {loading ? (
            <Box my={3}>
              <CircularProgress />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Recalculating hash chain across database blocks...
              </Typography>
            </Box>
          ) : result?.valid ? (
            <Box>
              <Alert severity="success" icon={<VerifiedUserIcon />} sx={{ mb: 3 }}>
                <strong>Hash-Chain Verification Successful: 100% Chain Integrity</strong>
              </Alert>
              <Typography variant="h6" fontWeight="bold">
                {result.totalEntries} Audit Blocks Verified
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 500, mx: 'auto' }}>
                All historical state transitions, supervisor reviews, and passport issuances match their respective cryptographic hash signatures with zero broken links detected.
              </Typography>
            </Box>
          ) : (
            <Alert severity="error">
              <strong>Broken Chain Link Detected!</strong>
              <Typography variant="caption" display="block">
                Block {result?.brokenIndex} (ID: {result?.entryId}) has mismatched hash. Expected: {result?.expectedHash}, Found: {result?.actualHash}.
              </Typography>
            </Alert>
          )}

          <Button
            variant="contained"
            color="primary"
            sx={{ mt: 4 }}
            onClick={runVerification}
            disabled={loading}
          >
            Re-Verify Entire Audit Chain
          </Button>
        </Paper>
      </Container>
    </DashboardLayout>
  );
}

export default ChainVerify;
