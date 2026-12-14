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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import { useAuth } from '../../contexts/AuthContext';

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'BUYER',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await register(formData);
      if (user.role === 'SELLER') navigate('/seller');
      else navigate('/buyer');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Box textAlign="center" mb={3}>
          <HowToRegIcon sx={{ fontSize: 44, color: 'primary.main', mb: 1 }} />
          <Typography variant="h5" fontWeight="bold">
            Create an Account
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Join BhoomiTrust Karnataka Land Marketplace
          </Typography>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <form onSubmit={handleSubmit}>
          <TextField
            name="fullName"
            label="Full Legal Name"
            fullWidth
            required
            margin="normal"
            value={formData.fullName}
            onChange={handleChange}
          />
          <TextField
            name="email"
            label="Email Address"
            type="email"
            fullWidth
            required
            margin="normal"
            value={formData.email}
            onChange={handleChange}
          />
          <TextField
            name="phone"
            label="Mobile Phone (+91)"
            fullWidth
            required
            margin="normal"
            value={formData.phone}
            onChange={handleChange}
            placeholder="+919876543210"
          />
          <TextField
            name="password"
            label="Password"
            type="password"
            fullWidth
            required
            margin="normal"
            value={formData.password}
            onChange={handleChange}
            helperText="Minimum 8 characters"
          />

          <FormControl fullWidth margin="normal">
            <InputLabel>I want to register as</InputLabel>
            <Select
              name="role"
              value={formData.role}
              label="I want to register as"
              onChange={handleChange}
            >
              <MenuItem value="BUYER">Buyer (Explore & Verify)</MenuItem>
              <MenuItem value="SELLER">Seller / Landowner (List & Verify)</MenuItem>
            </Select>
          </FormControl>

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            size="large"
            disabled={loading}
            sx={{ mt: 3, mb: 2 }}
          >
            {loading ? 'Creating Account...' : 'Register'}
          </Button>
        </form>

        <Box textAlign="center" mt={2}>
          <Typography variant="body2">
            Already have an account?{' '}
            <Link component={RouterLink} to="/login" fontWeight="bold">
              Sign In
            </Link>
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}

export default Register;
