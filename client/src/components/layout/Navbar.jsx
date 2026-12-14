import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Chip,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import AccountCircle from '@mui/icons-material/AccountCircle';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import Brightness7Icon from '@mui/icons-material/Brightness7';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeContext } from '../../contexts/ThemeContext';

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { mode, toggleTheme } = useThemeContext();
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleMenu = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleLogout = async () => {
    handleClose();
    await logout();
    navigate('/');
  };

  const getDashboardPath = () => {
    if (!user) return '/';
    switch (user.role) {
      case 'SELLER':
        return '/seller';
      case 'SUPERVISOR':
      case 'SENIOR_SUPERVISOR':
        return '/supervisor';
      case 'ADMIN':
        return '/admin';
      case 'BUYER':
      default:
        return '/buyer';
    }
  };

  return (
    <AppBar position="sticky" color="inherit" elevation={1}>
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        {/* Brand */}
        <Box display="flex" alignItems="center" component={RouterLink} to="/" sx={{ textDecoration: 'none', color: 'inherit' }}>
          <VerifiedUserIcon sx={{ color: 'primary.main', mr: 1, fontSize: 32 }} />
          <Box>
            <Typography variant="h6" fontWeight="bold" sx={{ color: 'primary.main', lineHeight: 1.1 }}>
              BhoomiTrust
            </Typography>
            <Typography variant="caption" sx={{ color: 'secondary.main', fontWeight: 600 }}>
              Karnataka Land Marketplace
            </Typography>
          </Box>
        </Box>

        {/* Center / Navigation Links */}
        <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 2 }}>
          <Button component={RouterLink} to="/buyer" color="inherit">
            Explore Plots
          </Button>
          {isAuthenticated && (
            <Button component={RouterLink} to={getDashboardPath()} color="primary" variant="outlined" size="small">
              {user.role} Portal
            </Button>
          )}
        </Box>

        {/* Right controls */}
        <Box display="flex" alignItems="center" gap={1}>
          <IconButton onClick={toggleTheme} color="inherit" size="small">
            {mode === 'dark' ? <Brightness7Icon /> : <Brightness4Icon />}
          </IconButton>

          {isAuthenticated ? (
            <Box display="flex" alignItems="center">
              <Chip
                label={user.role.replace('_', ' ')}
                size="small"
                color={user.role === 'ADMIN' ? 'error' : user.role === 'SUPERVISOR' ? 'secondary' : 'primary'}
                sx={{ mr: 1, display: { xs: 'none', sm: 'inline-flex' } }}
              />
              <IconButton onClick={handleMenu} color="inherit">
                <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 14 }}>
                  {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                </Avatar>
              </IconButton>
              <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
                <MenuItem disabled>
                  <Typography variant="body2" fontWeight="bold">
                    {user.fullName}
                  </Typography>
                </MenuItem>
                <MenuItem component={RouterLink} to="/profile" onClick={handleClose}>
                  My Profile & KYC
                </MenuItem>
                <MenuItem component={RouterLink} to={getDashboardPath()} onClick={handleClose}>
                  Dashboard
                </MenuItem>
                <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
                  Logout
                </MenuItem>
              </Menu>
            </Box>
          ) : (
            <Box display="flex" gap={1}>
              <Button component={RouterLink} to="/login" variant="outlined" color="primary" size="small">
                Login
              </Button>
              <Button component={RouterLink} to="/register" variant="contained" color="primary" size="small">
                Register
              </Button>
            </Box>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}

export default Navbar;
