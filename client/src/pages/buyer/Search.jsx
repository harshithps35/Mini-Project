import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Grid,
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Slider,
} from '@mui/material';
import ViewListIcon from '@mui/icons-material/ViewList';
import MapIcon from '@mui/icons-material/Map';
import SearchIcon from '@mui/icons-material/Search';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import PropertyCard from '../../components/property/PropertyCard';
import MapView from '../../components/maps/MapView';
import Loader from '../../components/common/Loader';
import api from '../../services/api';

function Search() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'map'

  // Filters
  const [districts, setDistricts] = useState([]);
  const [taluks, setTaluks] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedTaluk, setSelectedTaluk] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    async function loadDistricts() {
      try {
        const res = await api.get('/locations/districts');
        setDistricts(res.data.data || []);
      } catch (err) {
        console.error(err);
      }
    }
    loadDistricts();
    handleSearch();
  }, []);

  const handleDistrictChange = async (e) => {
    const dId = e.target.value;
    setSelectedDistrict(dId);
    setSelectedTaluk('');
    if (dId) {
      const res = await api.get(`/locations/districts/${dId}/taluks`);
      setTaluks(res.data.data || []);
    } else {
      setTaluks([]);
    }
  };

  const handleSearch = async () => {
    setLoading(true);
    try {
      const params = {};
      if (selectedDistrict) params.districtId = selectedDistrict;
      if (selectedTaluk) params.talukId = selectedTaluk;
      if (propertyType) params.propertyType = propertyType;
      if (query) params.query = query;

      const res = await api.get('/buyer/search', { params });
      setProperties(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const markers = properties
    .filter((p) => p.latitude && p.longitude)
    .map((p) => ({
      lat: p.latitude,
      lng: p.longitude,
      title: p.title,
      subtitle: `${p.village || ''}, ${p.taluk?.name} • ₹${Number(p.listingPrice).toLocaleString('en-IN')}`,
    }));

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <Container maxWidth="lg" sx={{ py: 4, flexGrow: 1 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h4" fontWeight="bold">
              Explore Verified Plots
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Search authenticated land parcels with Land Trust Passports across Karnataka
            </Typography>
          </Box>

          <ToggleButtonGroup
            value={viewMode}
            exclusive
            onChange={(e, next) => next && setViewMode(next)}
            size="small"
          >
            <ToggleButton value="grid">
              <ViewListIcon sx={{ mr: 0.5 }} /> Grid View
            </ToggleButton>
            <ToggleButton value="map">
              <MapIcon sx={{ mr: 0.5 }} /> Map View
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>

        {/* Filter Bar */}
        <Paper elevation={1} sx={{ p: 2.5, mb: 4, borderRadius: 2 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={3}>
              <TextField
                placeholder="Search village, layout, code..."
                fullWidth
                size="small"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </Grid>
            <Grid item xs={6} sm={2.5}>
              <FormControl fullWidth size="small">
                <InputLabel>District</InputLabel>
                <Select
                  value={selectedDistrict}
                  label="District"
                  onChange={handleDistrictChange}
                >
                  <MenuItem value="">All Districts</MenuItem>
                  {districts.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={2.5}>
              <FormControl fullWidth size="small" disabled={!selectedDistrict}>
                <InputLabel>Taluk</InputLabel>
                <Select
                  value={selectedTaluk}
                  label="Taluk"
                  onChange={(e) => setSelectedTaluk(e.target.value)}
                >
                  <MenuItem value="">All Taluks</MenuItem>
                  {taluks.map((t) => (
                    <MenuItem key={t.id} value={t.id}>
                      {t.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={2.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Property Type</InputLabel>
                <Select
                  value={propertyType}
                  label="Property Type"
                  onChange={(e) => setPropertyType(e.target.value)}
                >
                  <MenuItem value="">All Types</MenuItem>
                  <MenuItem value="RESIDENTIAL_PLOT">Residential Plot</MenuItem>
                  <MenuItem value="LAYOUT_SITE">Layout Site</MenuItem>
                  <MenuItem value="AGRICULTURAL_LAND">Agricultural Land</MenuItem>
                  <MenuItem value="CONVERTED_LAND">Converted Land</MenuItem>
                  <MenuItem value="COMMERCIAL_PLOT">Commercial Plot</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={6} sm={1.5}>
              <Button
                variant="contained"
                color="primary"
                fullWidth
                startIcon={<SearchIcon />}
                onClick={handleSearch}
              >
                Search
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {loading ? (
          <Loader message="Searching verified properties..." />
        ) : properties.length === 0 ? (
          <Box textAlign="center" py={8}>
            <Typography variant="h6" color="text.secondary">
              No verified properties found matching your criteria.
            </Typography>
          </Box>
        ) : viewMode === 'grid' ? (
          <Grid container spacing={3}>
            {properties.map((p) => (
              <Grid item xs={12} sm={6} md={4} key={p.id}>
                <PropertyCard property={p} />
              </Grid>
            ))}
          </Grid>
        ) : (
          <Box>
            <MapView
              markers={markers}
              height="550px"
              center={markers.length > 0 ? [markers[0].lat, markers[0].lng] : [12.9716, 77.5946]}
              showRadius={true}
            />
          </Box>
        )}
      </Container>

      <Footer />
    </Box>
  );
}

export default Search;
