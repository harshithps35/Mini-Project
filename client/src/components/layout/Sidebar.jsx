import React from 'react';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Toolbar,
  Box,
  Typography,
} from '@mui/material';
import { NavLink, useLocation } from 'react-router-dom';
import DashboardIcon from '@mui/icons-material/Dashboard';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import ListAltIcon from '@mui/icons-material/ListAlt';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import VerifiedIcon from '@mui/icons-material/Verified';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import HistoryEduIcon from '@mui/icons-material/HistoryEdu';
import PeopleIcon from '@mui/icons-material/People';
import SettingsIcon from '@mui/icons-material/Settings';
import SecurityIcon from '@mui/icons-material/Security';
import SearchIcon from '@mui/icons-material/Search';
import { useAuth } from '../../contexts/AuthContext';

const drawerWidth = 240;

function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const getNavItems = () => {
    switch (user.role) {
      case 'SELLER':
        return [
          { text: 'Dashboard', path: '/seller', icon: <DashboardIcon /> },
          { text: 'Add Property', path: '/seller/add', icon: <AddCircleOutlineIcon /> },
          { text: 'My Listings', path: '/seller/listings', icon: <ListAltIcon /> },
          { text: 'Enquiries', path: '/seller/enquiries', icon: <QuestionAnswerIcon /> },
          { text: 'Site Visits', path: '/seller/visits', icon: <EventAvailableIcon /> },
        ];
      case 'SUPERVISOR':
      case 'SENIOR_SUPERVISOR':
        return [
          { text: 'Dashboard', path: '/supervisor', icon: <DashboardIcon /> },
          { text: 'Verification Queue', path: '/supervisor/queue', icon: <VerifiedIcon /> },
          { text: 'Buyer Reports', path: '/supervisor/reports', icon: <ReportProblemIcon /> },
          { text: 'Audit Log', path: '/supervisor/audit', icon: <HistoryEduIcon /> },
        ];
      case 'ADMIN':
        return [
          { text: 'User Management', path: '/admin/users', icon: <PeopleIcon /> },
          { text: 'Platform Config', path: '/admin/config', icon: <SettingsIcon /> },
          { text: 'Audit Trail', path: '/admin/audit', icon: <HistoryEduIcon /> },
          { text: 'Chain Verification', path: '/admin/chain-verify', icon: <SecurityIcon /> },
        ];
      case 'BUYER':
      default:
        return [
          { text: 'Search Plots', path: '/buyer', icon: <SearchIcon /> },
          { text: 'Compare Plots', path: '/buyer/compare', icon: <ListAltIcon /> },
        ];
    }
  };

  const navItems = getNavItems();

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: {
          width: drawerWidth,
          boxSizing: 'border-box',
          borderRight: '1px solid rgba(0, 0, 0, 0.08)',
        },
      }}
    >
      <Toolbar />
      <Box sx={{ overflow: 'auto', p: 2 }}>
        <Typography variant="overline" color="text.secondary" fontWeight="bold">
          {user.role.replace('_', ' ')} PORTAL
        </Typography>
        <List sx={{ mt: 1 }}>
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
                <ListItemButton
                  component={NavLink}
                  to={item.path}
                  selected={isActive}
                  sx={{
                    borderRadius: 2,
                    '&.Mui-selected': {
                      backgroundColor: 'primary.light',
                      color: 'primary.contrastText',
                      '& .MuiListItemIcon-root': {
                        color: 'primary.contrastText',
                      },
                      '&:hover': {
                        backgroundColor: 'primary.main',
                      },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40, color: isActive ? 'inherit' : 'primary.main' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText primary={item.text} primaryTypographyProps={{ fontSize: 14, fontWeight: isActive ? 600 : 400 }} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        <Divider sx={{ my: 2 }} />
        <Typography variant="caption" color="text.secondary" display="block">
          Logged in as:
        </Typography>
        <Typography variant="body2" fontWeight="bold" noWrap>
          {user.fullName}
        </Typography>
        <Typography variant="caption" color="success.main" fontWeight="600">
          ● KYC {user.kycStatus}
        </Typography>
      </Box>
    </Drawer>
  );
}

export default Sidebar;
