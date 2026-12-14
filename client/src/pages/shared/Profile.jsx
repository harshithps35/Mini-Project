import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Divider,
  Grid,
  Button,
  Chip,
  Alert,
} from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import DashboardLayout from '../../components/layout/DashboardLayout';

function Profile() {
  const { user } = useAuth();
  const [kycLoading, setKycLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSimulateKyc = async () => {
    setKycLoading(true);
    try {
      const res = await api.post('/kyc/start', {
        kycMethod: 'DIGILOCKER',
        declaredName: user?.fullName,
      });
      setMessage(res.data.message || 'KYC verified successfully!');
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      setMessage('KYC verification error: ' + (err.response?.data?.message || err.message));
    } finally {
      setKycLoading(false);
    }
  };

  if (!user) return null;

  return (
    <DashboardLayout>
      <Container maxWidth="md">
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          User Profile & Verification
        </Typography>

        {message && <Alert severity="info" sx={{ mb: 3 }}>{message}</Alert>}

        <Paper elevation={2} sx={{ p: 4, borderRadius: 3, mb: 4 }}>
          <Box display="flex" alignItems="center" gap={2} mb={3}>
            <AccountCircleIcon sx={{ fontSize: 64, color: 'primary.main' }} />
            <Box>
              <Typography variant="h5" fontWeight="bold">
                {user.fullName}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user.email} • {user.phone}
              </Typography>
              <Box mt={1} display="flex" gap={1}>
                <Chip label={`Role: ${user.role}`} size="small" color="primary" />
                <Chip
                  label={`KYC: ${user.kycStatus}`}
                  size="small"
                  color={user.kycStatus === 'VERIFIED' ? 'success' : 'warning'}
                />
              </Box>
            </Box>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Typography variant="h6" fontWeight="bold" gutterBottom>
            DPDP Act Compliance & KYC Status
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Under the Digital Personal Data Protection Act 2023, BhoomiTrust does not store raw Aadhaar or PAN card numbers. Verification is conducted via authorized DigiLocker reference tokens or supervisor manual review.
          </Typography>

          {user.kycStatus === 'VERIFIED' ? (
            <Alert severity="success" icon={<VerifiedUserIcon />}>
              Your identity is verified. You are authorized to list properties and perform actions on the platform.
            </Alert>
          ) : (
            <Box sx={{ bgcolor: 'background.default', p: 3, borderRadius: 2 }}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Identity Verification Pending
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Simulate instant DigiLocker / e-KYC integration to complete your profile verification:
              </Typography>
              <Button
                variant="contained"
                color="primary"
                onClick={handleSimulateKyc}
                disabled={kycLoading}
              >
                {kycLoading ? 'Verifying...' : 'Verify Identity with DigiLocker'}
              </Button>
            </Box>
          )}
        </Paper>
      </Container>
    </DashboardLayout>
  );
}

export default Profile;
