import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Grid,
  FormControlLabel,
  Checkbox,
  TextField,
  Alert,
  Divider,
  RadioGroup,
  Radio,
  FormControl,
  FormLabel,
} from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import CameraAltIcon from '@mui/icons-material/CameraAlt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/common/Loader';
import api from '../../services/api';

function InspectionForm() {
  const { propertyId } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [inspection, setInspection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [gps, setGps] = useState({ lat: null, lng: null, accuracy: null });
  const [gpsStatus, setGpsStatus] = useState('');
  const [photos, setPhotos] = useState([]);
  const [checklist, setChecklist] = useState({
    boundaries_visible: true,
    access_road: true,
    road_width_matches: true,
    area_appears_consistent: true,
    surroundings_match_description: true,
    no_visible_encroachment: true,
    no_visible_dispute_signs: true,
    utilities_observed: true,
  });
  const [observations, setObservations] = useState('');
  const [recommendation, setRecommendation] = useState('APPROVE');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const propRes = await api.get(`/properties/${propertyId}`);
        const prop = propRes.data.data;
        setProperty(prop);

        // Check if an inspection exists, else schedule one for today
        if (prop.inspections && prop.inspections.length > 0) {
          setInspection(prop.inspections[0]);
        } else {
          const inspRes = await api.post('/inspections', {
            propertyId,
            scheduledDate: new Date().toISOString(),
          });
          setInspection(inspRes.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [propertyId]);

  const handleCaptureGps = () => {
    setGpsStatus('Requesting browser high-accuracy GPS...');
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsStatus(`GPS Captured: Lat ${pos.coords.latitude.toFixed(6)}, Lng ${pos.coords.longitude.toFixed(6)} (Accuracy ±${pos.coords.accuracy.toFixed(1)}m)`);
      },
      (err) => {
        // Fallback for desktop demo simulation
        const fallbackLat = Number(property.latitude) + 0.00005;
        const fallbackLng = Number(property.longitude) + 0.00004;
        setGps({ lat: fallbackLat, lng: fallbackLng, accuracy: 5 });
        setGpsStatus(`Simulated on-site GPS (accuracy ±5.0m): ${fallbackLat.toFixed(6)}, ${fallbackLng.toFixed(6)}`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !inspection) return;

    const form = new FormData();
    form.append('photo', file);
    form.append('caption', 'On-ground field photo');
    if (gps.lat) {
      form.append('gpsLatitude', gps.lat);
      form.append('gpsLongitude', gps.lng);
      form.append('gpsAccuracyM', gps.accuracy);
    }

    try {
      const res = await api.post(`/inspections/${inspection.id}/evidence`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPhotos([...photos, res.data.data]);
      setMsg('Inspection photo uploaded and GPS-tagged.');
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleSubmitInspection = async () => {
    if (!inspection) return;
    setSubmitting(true);
    try {
      await api.put(`/inspections/${inspection.id}/complete`, {
        checklist,
        observations,
        recommendation,
        gpsLatitude: gps.lat,
        gpsLongitude: gps.lng,
        gpsAccuracyM: gps.accuracy,
      });

      setMsg('Inspection completed successfully. Property returned to UNDER_REVIEW for final sign-off.');
      setTimeout(() => navigate(`/supervisor/review/${propertyId}`), 1200);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading physical inspection workspace..." /></DashboardLayout>;
  if (!property) return <DashboardLayout><Alert severity="error">Property not found</Alert></DashboardLayout>;

  return (
    <DashboardLayout>
      <Container maxWidth="md">
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Physical Site Inspection
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Capture GPS coordinates, live photographs, and observe on-ground conditions for {property.propertyCode}.
        </Typography>

        {msg && <Alert severity="success" sx={{ mb: 3 }}>{msg}</Alert>}

        <Paper elevation={2} sx={{ p: 4, borderRadius: 3, mb: 4 }}>
          {/* Step 1: GPS Capture */}
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            1. GPS Accuracy Validation
          </Typography>
          <Box display="flex" alignItems="center" gap={2} my={2}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<MyLocationIcon />}
              onClick={handleCaptureGps}
            >
              Capture On-Site GPS Coordinates
            </Button>
            {gps.lat && (
              <Chip
                label={`Accuracy: ±${gps.accuracy?.toFixed(1)}m`}
                color={gps.accuracy <= 30 ? 'success' : 'warning'}
                size="small"
              />
            )}
          </Box>
          {gpsStatus && (
            <Typography variant="caption" color="text.secondary" display="block">
              {gpsStatus}
            </Typography>
          )}

          <Divider sx={{ my: 3 }} />

          {/* Step 2: Photo Capture */}
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            2. Live On-Site Photography
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" mb={2}>
            Take photos of boundary stones (*kallu*), access road, surroundings, and utility poles.
          </Typography>

          <Button
            variant="outlined"
            component="label"
            startIcon={<CameraAltIcon />}
            sx={{ mb: 2 }}
          >
            Upload Site Photo
            <input type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
          </Button>

          {photos.length > 0 && (
            <Box display="flex" gap={1} flexWrap="wrap" mb={2}>
              {photos.map((p, idx) => (
                <Chip key={idx} label={`Photo ${idx + 1} (GPS Tagged)`} color="success" size="small" />
              ))}
            </Box>
          )}

          <Divider sx={{ my: 3 }} />

          {/* Step 3: Observation Checklist */}
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            3. On-Ground Observation Checklist
          </Typography>
          <Grid container spacing={1}>
            {[
              { key: 'boundaries_visible', label: 'Property boundaries / survey stones clearly visible' },
              { key: 'access_road', label: 'Access road exists and appears usable' },
              { key: 'road_width_matches', label: 'Road width appears consistent with listing declaration' },
              { key: 'area_appears_consistent', label: 'Physical area appears consistent with listing dimensions' },
              { key: 'surroundings_match_description', label: 'Surroundings appear consistent with description' },
              { key: 'no_visible_encroachment', label: 'No visible encroachment indicators observed' },
              { key: 'no_visible_dispute_signs', label: 'No dispute notices or physical boundary conflict signs' },
              { key: 'utilities_observed', label: 'Water / electricity utilities observed in vicinity' },
            ].map((item) => (
              <Grid item xs={12} sm={6} key={item.key}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={checklist[item.key]}
                      onChange={(e) => setChecklist({ ...checklist, [item.key]: e.target.checked })}
                    />
                  }
                  label={<Typography variant="body2">{item.label}</Typography>}
                />
              </Grid>
            ))}
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* Step 4: Observations & Recommendation */}
          <Typography variant="h6" fontWeight="bold" gutterBottom>
            4. Field Observations & Recommendation
          </Typography>
          <TextField
            label="Inspector Observations"
            multiline
            rows={3}
            fullWidth
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            placeholder="Record any physical findings, boundary marks, road condition..."
            sx={{ mb: 3 }}
          />

          <FormControl component="fieldset" sx={{ mb: 3 }}>
            <FormLabel component="legend">Inspector Recommendation</FormLabel>
            <RadioGroup
              row
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)}
            >
              <FormControlLabel value="APPROVE" control={<Radio color="success" />} label="Approve Physical Verification" />
              <FormControlLabel value="REQUEST_CORRECTION" control={<Radio color="warning" />} label="Request Correction" />
              <FormControlLabel value="REJECT" control={<Radio color="error" />} label="Reject Listing" />
            </RadioGroup>
          </FormControl>

          <Box display="flex" justifyContent="flex-end">
            <Button
              variant="contained"
              color="primary"
              size="large"
              disabled={submitting}
              onClick={handleSubmitInspection}
            >
              {submitting ? 'Submitting...' : 'Complete & Return to Review'}
            </Button>
          </Box>
        </Paper>
      </Container>
    </DashboardLayout>
  );
}

export default InspectionForm;
