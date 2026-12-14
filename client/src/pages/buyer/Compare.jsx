import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
} from '@mui/material';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import api from '../../services/api';
import { formatCurrency, formatArea } from '../../utils/formatters';

function Compare() {
  const [properties, setProperties] = useState([]);
  const [selectedIds, setSelectedIds] = useState(['', '']);

  useEffect(() => {
    async function loadProperties() {
      try {
        const res = await api.get('/buyer/search');
        const list = res.data.data || [];
        setProperties(list);
        if (list.length >= 2) {
          setSelectedIds([list[0].id, list[1].id]);
        } else if (list.length === 1) {
          setSelectedIds([list[0].id, '']);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadProperties();
  }, []);

  const p1 = properties.find((p) => p.id === selectedIds[0]);
  const p2 = properties.find((p) => p.id === selectedIds[1]);

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <Container maxWidth="lg" sx={{ py: 6, flexGrow: 1 }}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Compare Verified Properties
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Side-by-side comparison of verified facts and Land Trust Passport coverage (no algorithmic bias or false scoring)
        </Typography>

        <Grid container spacing={3} mb={4}>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Select Property 1</InputLabel>
              <Select
                value={selectedIds[0]}
                label="Select Property 1"
                onChange={(e) => setSelectedIds([e.target.value, selectedIds[1]])}
              >
                {properties.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.propertyCode} - {p.title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Select Property 2</InputLabel>
              <Select
                value={selectedIds[1]}
                label="Select Property 2"
                onChange={(e) => setSelectedIds([selectedIds[0], e.target.value])}
              >
                {properties.map((p) => (
                  <MenuItem key={p.id} value={p.id}>
                    {p.propertyCode} - {p.title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>

        <Paper elevation={1} sx={{ borderRadius: 2, overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead sx={{ bgcolor: 'rgba(0,0,0,0.02)' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold', width: '25%' }}>Attribute</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', width: '37.5%' }}>
                    {p1 ? `${p1.propertyCode}` : 'Select a plot'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold', width: '37.5%' }}>
                    {p2 ? `${p2.propertyCode}` : 'Select a plot'}
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow hover>
                  <TableCell fontWeight="bold">Title</TableCell>
                  <TableCell>{p1?.title || '—'}</TableCell>
                  <TableCell>{p2?.title || '—'}</TableCell>
                </TableRow>
                <TableRow hover>
                  <TableCell>Listing Price</TableCell>
                  <TableCell sx={{ fontWeight: 'bold', color: 'secondary.main' }}>
                    {p1 ? formatCurrency(p1.listingPrice) : '—'}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 'bold', color: 'secondary.main' }}>
                    {p2 ? formatCurrency(p2.listingPrice) : '—'}
                  </TableCell>
                </TableRow>
                <TableRow hover>
                  <TableCell>Area</TableCell>
                  <TableCell>{p1 ? formatArea(p1.areaEntered, p1.areaUnit) : '—'}</TableCell>
                  <TableCell>{p2 ? formatArea(p2.areaEntered, p2.areaUnit) : '—'}</TableCell>
                </TableRow>
                <TableRow hover>
                  <TableCell>Location</TableCell>
                  <TableCell>{p1 ? `${p1.village || ''}, ${p1.taluk?.name}, ${p1.district?.name}` : '—'}</TableCell>
                  <TableCell>{p2 ? `${p2.village || ''}, ${p2.taluk?.name}, ${p2.district?.name}` : '—'}</TableCell>
                </TableRow>
                <TableRow hover>
                  <TableCell>Property Type</TableCell>
                  <TableCell>{p1?.propertyType.replace(/_/g, ' ') || '—'}</TableCell>
                  <TableCell>{p2?.propertyType.replace(/_/g, ' ') || '—'}</TableCell>
                </TableRow>
                <TableRow hover>
                  <TableCell>Road Width</TableCell>
                  <TableCell>{p1?.roadWidthFt ? `${p1.roadWidthFt} ft` : '—'}</TableCell>
                  <TableCell>{p2?.roadWidthFt ? `${p2.roadWidthFt} ft` : '—'}</TableCell>
                </TableRow>
                <TableRow hover>
                  <TableCell>Facing</TableCell>
                  <TableCell>{p1?.facing || '—'}</TableCell>
                  <TableCell>{p2?.facing || '—'}</TableCell>
                </TableRow>
                <TableRow hover>
                  <TableCell>Verification Standing</TableCell>
                  <TableCell>{p1 ? <StatusBadge status={p1.status} /> : '—'}</TableCell>
                  <TableCell>{p2 ? <StatusBadge status={p2.status} /> : '—'}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Container>

      <Footer />
    </Box>
  );
}

export default Compare;
