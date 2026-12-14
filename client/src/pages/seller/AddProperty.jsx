import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Stepper,
  Step,
  StepLabel,
  Button,
  Grid,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox,
  Alert,
  Divider,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import LocationPicker from '../../components/maps/LocationPicker';
import api from '../../services/api';

const steps = ['Basic Details', 'Karnataka Location & Map', 'Identifiers & Ownership', 'Documents & Images', 'Review & Submit'];

function AddProperty() {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Districts & Taluks
  const [districts, setDistricts] = useState([]);
  const [taluks, setTaluks] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    propertyType: 'RESIDENTIAL_PLOT',
    listingPrice: '',
    areaEntered: '',
    areaUnit: 'SQ_FT',
    roadWidthFt: '30',
    facing: 'EAST',
    dimensions: '30x40',
    districtId: '',
    talukId: '',
    hobli: '',
    village: '',
    address: '',
    pincode: '560064',
    latitude: 13.1007,
    longitude: 77.5963,
    surveyNumber: '',
    khataNumber: '',
    khataType: 'A_KHATA',
    pid: '',
    layoutName: '',
    siteNumber: '',
    registeredOwnerNames: '',
    sellerRelationship: 'OWNER',
    isConverted: false,
    jurisdiction: 'BBMP_URBAN',
  });

  const [documentFiles, setDocumentFiles] = useState({
    SALE_DEED: null,
    KHATA_CERTIFICATE: null,
    ENCUMBRANCE_CERTIFICATE: null,
    TAX_RECEIPT: null,
  });

  const [imageFiles, setImageFiles] = useState([]);

  useEffect(() => {
    async function loadDistricts() {
      try {
        const res = await api.get('/locations/districts');
        setDistricts(res.data.data || []);
        if (res.data.data && res.data.data.length > 0) {
          const firstDist = res.data.data[0];
          setFormData((prev) => ({ ...prev, districtId: firstDist.id }));
          loadTaluks(firstDist.id);
        }
      } catch (err) {
        console.error('Failed to load districts', err);
      }
    }
    loadDistricts();
  }, []);

  const loadTaluks = async (districtId) => {
    try {
      const res = await api.get(`/locations/districts/${districtId}/taluks`);
      setTaluks(res.data.data || []);
      if (res.data.data && res.data.data.length > 0) {
        setFormData((prev) => ({ ...prev, talukId: res.data.data[0].id }));
      }
    } catch (err) {
      console.error('Failed to load taluks', err);
    }
  };

  const handleDistrictChange = (e) => {
    const dId = e.target.value;
    setFormData({ ...formData, districtId: dId });
    loadTaluks(dId);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleLocationChange = ({ lat, lng }) => {
    setFormData((prev) => ({ ...prev, latitude: lat, longitude: lng }));
  };

  const handleNext = () => {
    setError('');
    if (activeStep === 0) {
      if (!formData.title || !formData.listingPrice || !formData.areaEntered) {
        setError('Please fill in all mandatory fields in this step.');
        return;
      }
    } else if (activeStep === 1) {
      if (!formData.districtId || !formData.talukId || !formData.address) {
        setError('Please provide district, taluk, and address.');
        return;
      }
    }
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => setActiveStep((prev) => prev - 1);

  const handleSubmit = async () => {
    setLoading(true);
    setError('');

    try {
      // 1. Create property record
      const owners = formData.registeredOwnerNames
        ? formData.registeredOwnerNames.split(',').map((s) => s.trim())
        : ['Owner'];

      const payload = {
        ...formData,
        registeredOwnerNames: owners,
      };

      const propRes = await api.post('/properties', payload);
      const property = propRes.data.data;

      // 2. Upload documents if provided
      for (const [docType, file] of Object.entries(documentFiles)) {
        if (file) {
          const docForm = new FormData();
          docForm.append('file', file);
          docForm.append('docType', docType);
          await api.post(`/properties/${property.id}/documents`, docForm, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
      }

      // 3. Upload images if provided
      if (imageFiles.length > 0) {
        const imgForm = new FormData();
        imageFiles.forEach((f) => imgForm.append('images', f));
        await api.post(`/properties/${property.id}/images`, imgForm, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      // Automatically submit for initial screening
      await api.post(`/properties/${property.id}/submit`);

      navigate('/seller/listings');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to submit property');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <Container maxWidth="md">
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          List a Land Parcel
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Provide accurate Karnataka land identifiers and documents to begin the verification workflow.
        </Typography>

        <Paper sx={{ p: 4, borderRadius: 3, mb: 4 }} elevation={2}>
          <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

          {/* STEP 0: Basic Details */}
          {activeStep === 0 && (
            <Box>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Property Details
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    name="title"
                    label="Listing Title"
                    placeholder="e.g. 1,200 sq.ft DC Converted Residential Plot in Yelahanka"
                    fullWidth
                    required
                    value={formData.title}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth required>
                    <InputLabel>Property Type</InputLabel>
                    <Select
                      name="propertyType"
                      value={formData.propertyType}
                      label="Property Type"
                      onChange={handleChange}
                    >
                      <MenuItem value="RESIDENTIAL_PLOT">Residential Plot</MenuItem>
                      <MenuItem value="LAYOUT_SITE">Layout Site</MenuItem>
                      <MenuItem value="AGRICULTURAL_LAND">Agricultural Land</MenuItem>
                      <MenuItem value="CONVERTED_LAND">Converted Land</MenuItem>
                      <MenuItem value="COMMERCIAL_PLOT">Commercial Plot</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="listingPrice"
                    label="Listing Price (INR ₹)"
                    type="number"
                    fullWidth
                    required
                    value={formData.listingPrice}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="areaEntered"
                    label="Land Area"
                    type="number"
                    fullWidth
                    required
                    value={formData.areaEntered}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Area Unit</InputLabel>
                    <Select
                      name="areaUnit"
                      value={formData.areaUnit}
                      label="Area Unit"
                      onChange={handleChange}
                    >
                      <MenuItem value="SQ_FT">Square Feet (sq.ft)</MenuItem>
                      <MenuItem value="SQ_M">Square Meters (sq.m)</MenuItem>
                      <MenuItem value="GUNTA">Gunta (1,089 sq.ft)</MenuItem>
                      <MenuItem value="ACRE">Acre (43,560 sq.ft)</MenuItem>
                      <MenuItem value="CENT">Cent (435.6 sq.ft)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    name="roadWidthFt"
                    label="Road Width (Feet)"
                    type="number"
                    fullWidth
                    value={formData.roadWidthFt}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    name="facing"
                    label="Facing"
                    placeholder="East, North, etc."
                    fullWidth
                    value={formData.facing}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    name="dimensions"
                    label="Dimensions"
                    placeholder="30x40, 40x60"
                    fullWidth
                    value={formData.dimensions}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    name="description"
                    label="Detailed Description"
                    multiline
                    rows={3}
                    fullWidth
                    value={formData.description}
                    onChange={handleChange}
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 1: Karnataka Location */}
          {activeStep === 1 && (
            <Box>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Karnataka Location & Geo-Pinning
              </Typography>
              <Grid container spacing={2} mb={3}>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth required>
                    <InputLabel>District (LGD)</InputLabel>
                    <Select
                      name="districtId"
                      value={formData.districtId}
                      label="District (LGD)"
                      onChange={handleDistrictChange}
                    >
                      {districts.map((d) => (
                        <MenuItem key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth required>
                    <InputLabel>Taluk</InputLabel>
                    <Select
                      name="talukId"
                      value={formData.talukId}
                      label="Taluk"
                      onChange={handleChange}
                    >
                      {taluks.map((t) => (
                        <MenuItem key={t.id} value={t.id}>
                          {t.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="village"
                    label="Village / Hobli / Locality"
                    fullWidth
                    required
                    value={formData.village}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="pincode"
                    label="Pincode"
                    fullWidth
                    value={formData.pincode}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    name="address"
                    label="Full Postal Address"
                    fullWidth
                    required
                    value={formData.address}
                    onChange={handleChange}
                  />
                </Grid>
              </Grid>

              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Interactive Map Coordinates (Leaflet & OpenStreetMap)
              </Typography>
              <LocationPicker
                value={{ lat: formData.latitude, lng: formData.longitude }}
                onChange={handleLocationChange}
              />
            </Box>
          )}

          {/* STEP 2: Identifiers & Ownership */}
          {activeStep === 2 && (
            <Box>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Karnataka Statutory Identifiers
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="surveyNumber"
                    label="Survey Number / Hissa (Rural / Agri)"
                    placeholder="e.g. 45/2A"
                    fullWidth
                    value={formData.surveyNumber}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="khataNumber"
                    label="Khata Number (Urban / Gram Tana)"
                    placeholder="e.g. 102/45"
                    fullWidth
                    value={formData.khataNumber}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Khata Type</InputLabel>
                    <Select
                      name="khataType"
                      value={formData.khataType}
                      label="Khata Type"
                      onChange={handleChange}
                    >
                      <MenuItem value="A_KHATA">A Khata (BBMP/BDA Sanctioned)</MenuItem>
                      <MenuItem value="B_KHATA">B Khata (Revenue Register)</MenuItem>
                      <MenuItem value="NOT_APPLICABLE">Not Applicable (Rural RTC)</MenuItem>
                      <MenuItem value="UNKNOWN">Unknown</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="pid"
                    label="PID (BBMP Property ID)"
                    placeholder="e.g. 001-W0123-45"
                    fullWidth
                    value={formData.pid}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="layoutName"
                    label="Layout / Colony Name"
                    fullWidth
                    value={formData.layoutName}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    name="siteNumber"
                    label="Site / Plot Number"
                    fullWidth
                    value={formData.siteNumber}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    name="registeredOwnerNames"
                    label="Registered Owner Names (as per Sale Deed / Pahani)"
                    helperText="Comma separated if multiple joint owners (e.g. Ramesh K, Lakshmi R)"
                    fullWidth
                    required
                    value={formData.registeredOwnerNames}
                    onChange={handleChange}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Seller's Relationship to Property</InputLabel>
                    <Select
                      name="sellerRelationship"
                      value={formData.sellerRelationship}
                      label="Seller's Relationship to Property"
                      onChange={handleChange}
                    >
                      <MenuItem value="OWNER">Direct Owner</MenuItem>
                      <MenuItem value="CO_OWNER">Co-Owner / Joint Holder</MenuItem>
                      <MenuItem value="POA_HOLDER">Power of Attorney Holder</MenuItem>
                      <MenuItem value="LEGAL_HEIR">Legal Heir</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        name="isConverted"
                        checked={formData.isConverted}
                        onChange={handleChange}
                      />
                    }
                    label="Non-Agricultural Land (DC Conversion Sanctioned)"
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 3: Documents & Images */}
          {activeStep === 3 && (
            <Box>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Upload Mandatory Evidence & Photos
              </Typography>
              <Alert severity="info" sx={{ mb: 3 }}>
                Uploaded documents are stored in private encrypted storage and made accessible to assigned supervisors only.
              </Alert>

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight="bold">
                      1. Registered Sale Deed / Mother Deed *
                    </Typography>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) =>
                        setDocumentFiles({ ...documentFiles, SALE_DEED: e.target.files[0] })
                      }
                      style={{ marginTop: 8 }}
                    />
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight="bold">
                      2. Khata Certificate / RTC Pahani *
                    </Typography>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) =>
                        setDocumentFiles({ ...documentFiles, KHATA_CERTIFICATE: e.target.files[0] })
                      }
                      style={{ marginTop: 8 }}
                    />
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight="bold">
                      3. Encumbrance Certificate (EC) *
                    </Typography>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) =>
                        setDocumentFiles({ ...documentFiles, ENCUMBRANCE_CERTIFICATE: e.target.files[0] })
                      }
                      style={{ marginTop: 8 }}
                    />
                  </Paper>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight="bold">
                      4. Property Tax Receipt
                    </Typography>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={(e) =>
                        setDocumentFiles({ ...documentFiles, TAX_RECEIPT: e.target.files[0] })
                      }
                      style={{ marginTop: 8 }}
                    />
                  </Paper>
                </Grid>

                <Grid item xs={12}>
                  <Divider sx={{ my: 2 }} />
                  <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                    Property Photos (up to 5)
                  </Typography>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => setImageFiles(Array.from(e.target.files))}
                  />
                </Grid>
              </Grid>
            </Box>
          )}

          {/* STEP 4: Review & Submit */}
          {activeStep === 4 && (
            <Box>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Review Listing Details
              </Typography>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, mb: 3 }}>
                <Typography variant="subtitle1" fontWeight="bold">
                  {formData.title}
                </Typography>
                <Typography variant="body2" color="secondary.main" fontWeight="bold">
                  Price: ₹{Number(formData.listingPrice).toLocaleString('en-IN')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Area: {formData.areaEntered} {formData.areaUnit}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Declared Owners: {formData.registeredOwnerNames}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Location: {formData.village}, Taluk ID: {formData.talukId} (Lat: {formData.latitude}, Lng: {formData.longitude})
                </Typography>
              </Paper>
              <Alert severity="warning">
                By submitting, this property will automatically trigger automated screening against the Karnataka Document Requirement matrix and will be assigned to a supervisor verification queue.
              </Alert>
            </Box>
          )}

          {/* Navigation Controls */}
          <Box display="flex" justifyContent="space-between" mt={4}>
            <Button disabled={activeStep === 0} onClick={handleBack}>
              Back
            </Button>
            {activeStep === steps.length - 1 ? (
              <Button
                variant="contained"
                color="primary"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? 'Submitting...' : 'Submit for Verification'}
              </Button>
            ) : (
              <Button variant="contained" color="primary" onClick={handleNext}>
                Next
              </Button>
            )}
          </Box>
        </Paper>
      </Container>
    </DashboardLayout>
  );
}

export default AddProperty;
