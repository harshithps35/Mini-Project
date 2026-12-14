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
  Select,
  MenuItem,
} from '@mui/material';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';

function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    try {
      const res = await api.get('/admin/users');
      setUsers(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}`, { role: newRole });
      loadUsers();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleKycReview = async (userId, kycStatus) => {
    try {
      await api.put(`/admin/kyc/${userId}/review`, {
        kycStatus,
        notes: `Admin manually approved KYC to ${kycStatus}`,
      });
      loadUsers();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading platform users..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        User & Role Governance
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Manage platform accounts, role-based authorization, and manual KYC approvals
      </Typography>

      <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email / Phone</TableCell>
                <TableCell>Role</TableCell>
                <TableCell>KYC Status</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell sx={{ fontWeight: 'bold' }}>{u.fullName}</TableCell>
                  <TableCell>
                    <Typography variant="body2">{u.email}</Typography>
                    <Typography variant="caption" color="text.secondary">{u.phone}</Typography>
                  </TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <MenuItem value="BUYER">BUYER</MenuItem>
                      <MenuItem value="SELLER">SELLER</MenuItem>
                      <MenuItem value="SUPERVISOR">SUPERVISOR</MenuItem>
                      <MenuItem value="SENIOR_SUPERVISOR">SENIOR SUPERVISOR</MenuItem>
                      <MenuItem value="ADMIN">ADMIN</MenuItem>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={u.kycStatus}
                      size="small"
                      color={u.kycStatus === 'VERIFIED' ? 'success' : 'warning'}
                    />
                  </TableCell>
                  <TableCell>{formatDate(u.createdAt)}</TableCell>
                  <TableCell align="right">
                    {u.kycStatus !== 'VERIFIED' ? (
                      <Button
                        size="small"
                        variant="outlined"
                        color="success"
                        onClick={() => handleKycReview(u.id, 'VERIFIED')}
                      >
                        Approve KYC
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        color="error"
                        onClick={() => handleKycReview(u.id, 'REJECTED')}
                      >
                        Revoke KYC
                      </Button>
                    )}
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

export default Users;
