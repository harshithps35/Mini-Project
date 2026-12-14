import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Alert,
  Link,
  Divider,
} from '@mui/material';
import { Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import { useAuth } from '../../contexts/AuthContext';

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else {
        switch (user.role) {
          case 'SELLER':
            navigate('/seller');
            break;
          case 'SUPERVISOR':
          case 'SENIOR_SUPERVISOR':
            navigate('/supervisor');
            break;
          case 'ADMIN':
            navigate('/admin');
            break;
          case 'BUYER':
          default:
            navigate('/buyer');
            break;
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password@123');
  };

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Box textAlign="center" mb={3}>
          <VerifiedUserIcon sx={{ fontSize: 48, color: 'primary.main', mb: 1 }} />
          <Typography variant="h5" fontWeight="bold">
            Sign In to BhoomiTrust
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Karnataka's Verified Land Marketplace
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <form onSubmit={handleSubmit}>
          <TextField
            label="Email Address"
            type="email"
            fullWidth
            required
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            required
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            size="large"
            disabled={loading}
            sx={{ mt: 3, mb: 2 }}
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <Box textAlign="center" mt={2}>
          <Typography variant="body2">
            Don't have an account?{' '}
            <Link component={RouterLink} to="/register" fontWeight="bold">
              Register here
            </Link>
          </Typography>
        </Box>

        <Divider sx={{ my: 3 }}>
          <Typography variant="caption" color="text.secondary">
            QUICK DEMO ACCOUNTS (Password: Password@123)
          </Typography>
        </Divider>

        <Box display="flex" flexWrap="wrap" gap={1} justifyContent="center">
          <Button size="small" variant="outlined" onClick={() => handleDemoLogin('seller.ramesh@example.com')}>
            Seller (Ramesh)
          </Button>
          <Button size="small" variant="outlined" color="secondary" onClick={() => handleDemoLogin('supervisor@landtrust.kar.gov.in')}>
            Field Supervisor
          </Button>
          <Button size="small" variant="outlined" color="primary" onClick={() => handleDemoLogin('buyer.anand@example.com')}>
            Buyer (Anand)
          </Button>
          <Button size="small" variant="outlined" color="error" onClick={() => handleDemoLogin('admin@landtrust.kar.gov.in')}>
            Admin
          </Button>
        </Box>
      </Paper>
    </Container>
  );
}

export default Login;
