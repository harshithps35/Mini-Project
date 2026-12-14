import React, { useState, useEffect } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import {
  Container,
  Typography,
  Grid,
  Box,
  Paper,
  Button,
  Chip,
  Tabs,
  Tab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SquareFootIcon from '@mui/icons-material/SquareFoot';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import QuestionAnswerIcon from '@mui/icons-material/QuestionAnswer';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import VerificationBadge from '../../components/property/VerificationBadge';
import TrustPassportView from '../../components/property/TrustPassportView';
import NearbyFacilitiesPanel from '../../components/property/NearbyFacilitiesPanel';
import MapView from '../../components/maps/MapView';
import Loader from '../../components/common/Loader';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../services/api';
import { formatCurrency, formatArea, formatDate } from '../../utils/formatters';
import { getPropertyImageUrl, handleImageError } from '../../utils/imageHelper';

function PropertyDetail() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();

  const [property, setProperty] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentTab, setCurrentTab] = useState(0);

  // Modals state
  const [visitModal, setVisitModal] = useState({ open: false, date: '', message: '' });
  const [enquiryModal, setEnquiryModal] = useState({ open: false, message: '' });
  const [reportModal, setReportModal] = useState({ open: false, type: 'INCORRECT_LOCATION', description: '' });
  const [actionAlert, setActionAlert] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const [propRes, facRes] = await Promise.all([
          api.get(`/buyer/properties/${id}`),
          api.get(`/buyer/properties/${id}/nearby`),
        ]);
        setProperty(propRes.data.data);
        setFacilities(facRes.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleBookVisit = async () => {
    try {
      await api.post('/buyer/site-visits', {
        propertyId: id,
        preferredDate: visitModal.date,
        message: visitModal.message,
      });
      setVisitModal({ open: false, date: '', message: '' });
      setActionAlert('Site visit requested! The seller will review and confirm your slot.');
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleSendEnquiry = async () => {
    try {
      await api.post('/buyer/enquiries', {
        propertyId: id,
        message: enquiryModal.message,
      });
      setEnquiryModal({ open: false, message: '' });
      setActionAlert('Enquiry sent to the seller.');
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleReportIssue = async () => {
    try {
      await api.post('/buyer/reports', {
        propertyId: id,
        reportType: reportModal.type,
        description: reportModal.description,
      });
      setReportModal({ open: false, type: 'INCORRECT_LOCATION', description: '' });
      setActionAlert('Report filed. Supervisor will investigate and contact the seller.');
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <Box sx={{ minHeight: '100vh' }}><Navbar /><Loader message="Loading verified property..." /><Footer /></Box>;
  if (!property) return <Box sx={{ minHeight: '100vh' }}><Navbar /><Container sx={{ py: 8 }}><Alert severity="error">Property not found</Alert></Container><Footer /></Box>;

  const rawImage = property.images && property.images.length > 0
    ? property.images[0].imageUrl
    : null;
  const primaryImage = getPropertyImageUrl(rawImage, property.propertyType);

  const marker = {
    lat: property.latitude,
    lng: property.longitude,
    title: property.title,
    subtitle: `${property.village || ''}, ${property.taluk?.name}`,
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <Container maxWidth="lg" sx={{ py: 4, flexGrow: 1 }}>
        {actionAlert && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setActionAlert('')}>{actionAlert}</Alert>}

        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={3} flexWrap="wrap" gap={2}>
          <Box>
            <Box display="flex" alignItems="center" gap={1.5} mb={1}>
              <VerificationBadge status={property.status} passportStatus={property.trustPassport?.status} size="medium" />
              <Chip label={property.propertyCode} color="primary" variant="outlined" sx={{ fontWeight: 'bold' }} />
            </Box>
            <Typography variant="h4" fontWeight="bold">
              {property.title}
            </Typography>
            <Box display="flex" alignItems="center" gap={0.5} mt={0.5} color="text.secondary">
              <LocationOnIcon fontSize="small" color="primary" />
              <Typography variant="body1">
                {property.village ? `${property.village}, ` : ''}{property.taluk?.name}, {property.district?.name} • Pincode: {property.pincode || 'N/A'}
              </Typography>
            </Box>
          </Box>

          <Box textAlign={{ xs: 'left', sm: 'right' }}>
            <Typography variant="h4" color="secondary.main" fontWeight="bold">
              {formatCurrency(property.listingPrice)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Rate: ~₹{Math.round(Number(property.listingPrice) / Number(property.areaInSqFt))}/sq.ft
            </Typography>
          </Box>
        </Box>

        {/* Gallery Hero */}
        <Paper elevation={1} sx={{ borderRadius: 3, overflow: 'hidden', mb: 4 }}>
          <Box
            component="img"
            src={primaryImage}
            alt={property.title}
            onError={(e) => handleImageError(e, property.propertyType)}
            sx={{ width: '100%', height: { xs: 260, md: 440 }, objectFit: 'cover' }}
          />
        </Paper>

        {/* Action Bar */}
        <Paper sx={{ p: 2, mb: 4, borderRadius: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Box display="flex" gap={2}>
            <Button
              variant="contained"
              color="primary"
              startIcon={<CalendarMonthIcon />}
              onClick={() => {
                if (!isAuthenticated) window.location.href = '/login';
                else setVisitModal({ ...visitModal, open: true });
              }}
            >
              Request Site Visit
            </Button>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<QuestionAnswerIcon />}
              onClick={() => {
                if (!isAuthenticated) window.location.href = '/login';
                else setEnquiryModal({ ...enquiryModal, open: true });
              }}
            >
              Send Enquiry
            </Button>
          </Box>
          <Button
            color="error"
            size="small"
            startIcon={<ReportProblemIcon />}
            onClick={() => {
              if (!isAuthenticated) window.location.href = '/login';
              else setReportModal({ ...reportModal, open: true });
            }}
          >
            Report Inaccuracy
          </Button>
        </Paper>

        {/* Tabs for Land Trust Passport vs Details vs Facilities vs Map */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={currentTab} onChange={(e, val) => setCurrentTab(val)} textColor="primary" indicatorColor="primary">
            <Tab label="🛡️ Land Trust Passport" sx={{ fontWeight: 'bold' }} />
            <Tab label="Property Specifications" sx={{ fontWeight: 'bold' }} />
            <Tab label={`Nearby Facilities (${facilities.length})`} sx={{ fontWeight: 'bold' }} />
            <Tab label="Location Map & Satellite" sx={{ fontWeight: 'bold' }} />
          </Tabs>
        </Box>

        {/* Tab 0: Trust Passport */}
        {currentTab === 0 && (
          <Box mb={4}>
            <TrustPassportView passport={property.trustPassport} property={property} />
          </Box>
        )}

        {/* Tab 1: Specifications */}
        {currentTab === 1 && (
          <Paper elevation={1} sx={{ p: 3, borderRadius: 2, mb: 4 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Parcel Specifications & Statutory Identifiers
            </Typography>
            <Grid container spacing={3} sx={{ mt: 1 }}>
              <Grid item xs={6} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block">Declared Area</Typography>
                <Typography variant="body1" fontWeight="600">{formatArea(property.areaEntered, property.areaUnit)} ({property.areaInSqFt} sq.ft)</Typography>
              </Grid>
              <Grid item xs={6} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block">Facing</Typography>
                <Typography variant="body1" fontWeight="600">{property.facing || 'Not specified'}</Typography>
              </Grid>
              <Grid item xs={6} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block">Dimensions</Typography>
                <Typography variant="body1" fontWeight="600">{property.dimensions || 'N/A'}</Typography>
              </Grid>
              <Grid item xs={6} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block">Road Width</Typography>
                <Typography variant="body1" fontWeight="600">{property.roadWidthFt ? `${property.roadWidthFt} ft` : 'N/A'}</Typography>
              </Grid>
              <Grid item xs={6} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block">Property Type</Typography>
                <Typography variant="body1" fontWeight="600">{property.propertyType.replace(/_/g, ' ')}</Typography>
              </Grid>
              <Grid item xs={6} sm={4}>
                <Typography variant="caption" color="text.secondary" display="block">Jurisdiction Type</Typography>
                <Typography variant="body1" fontWeight="600">{property.jurisdiction}</Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary" display="block">About this property</Typography>
                <Typography variant="body2" sx={{ mt: 0.5, lineHeight: 1.6 }}>{property.description || 'No description provided by seller.'}</Typography>
              </Grid>
            </Grid>
          </Paper>
        )}

        {/* Tab 2: Nearby Facilities */}
        {currentTab === 2 && (
          <Box mb={4}>
            <NearbyFacilitiesPanel facilities={facilities} />
          </Box>
        )}

        {/* Tab 3: Location Map */}
        {currentTab === 3 && (
          <Paper elevation={1} sx={{ p: 2, borderRadius: 2, mb: 4 }}>
            <MapView
              markers={[marker]}
              center={[Number(property.latitude), Number(property.longitude)]}
              zoom={14}
              showRadius={true}
              height="450px"
            />
            <Typography variant="caption" color="text.secondary" display="block" mt={1}>
              Circles indicate 1 km, 2 km, and 5 km straight-line radii from plot center.
            </Typography>
          </Paper>
        )}
      </Container>

      {/* Site Visit Modal */}
      <Dialog open={visitModal.open} onClose={() => setVisitModal({ ...visitModal, open: false })}>
        <DialogTitle>Request an In-Person Site Visit</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" paragraph>
            Schedule a convenient date to inspect {property.propertyCode} in person.
          </Typography>
          <TextField
            type="date"
            label="Preferred Visit Date"
            InputLabelProps={{ shrink: true }}
            fullWidth
            required
            sx={{ my: 2 }}
            value={visitModal.date}
            onChange={(e) => setVisitModal({ ...visitModal, date: e.target.value })}
          />
          <TextField
            label="Message or Timing Preferences"
            multiline
            rows={2}
            fullWidth
            value={visitModal.message}
            onChange={(e) => setVisitModal({ ...visitModal, message: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVisitModal({ ...visitModal, open: false })}>Cancel</Button>
          <Button variant="contained" color="primary" onClick={handleBookVisit}>Request Appointment</Button>
        </DialogActions>
      </Dialog>

      {/* Enquiry Modal */}
      <Dialog open={enquiryModal.open} onClose={() => setEnquiryModal({ ...enquiryModal, open: false })}>
        <DialogTitle>Contact Seller</DialogTitle>
        <DialogContent>
          <TextField
            label="Your Question"
            multiline
            rows={3}
            fullWidth
            required
            sx={{ mt: 1 }}
            placeholder="Ask about legal title, access road, boundary demarcation..."
            value={enquiryModal.message}
            onChange={(e) => setEnquiryModal({ ...enquiryModal, message: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEnquiryModal({ ...enquiryModal, open: false })}>Cancel</Button>
          <Button variant="contained" color="primary" onClick={handleSendEnquiry}>Send Enquiry</Button>
        </DialogActions>
      </Dialog>

      {/* Report Issue Modal */}
      <Dialog open={reportModal.open} onClose={() => setReportModal({ ...reportModal, open: false })}>
        <DialogTitle>Report Property Inaccuracy</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" paragraph>
            Our verification supervisors will triage your report and open a re-verification investigation if substantiated.
          </Typography>
          <FormControl fullWidth sx={{ my: 1 }}>
            <InputLabel>Issue Category</InputLabel>
            <Select
              value={reportModal.type}
              label="Issue Category"
              onChange={(e) => setReportModal({ ...reportModal, type: e.target.value })}
            >
              <MenuItem value="INCORRECT_LOCATION">Incorrect Location Coordinates</MenuItem>
              <MenuItem value="MISLEADING_PHOTOS">Misleading Photos or Boundaries</MenuItem>
              <MenuItem value="BOUNDARY_DISCREPANCY">Boundary Discrepancy</MenuItem>
              <MenuItem value="OUTDATED_INFORMATION">Outdated Information</MenuItem>
              <MenuItem value="SUSPICIOUS_SELLER">Suspicious Seller / Identity Claim</MenuItem>
              <MenuItem value="PRICE_DISCREPANCY">Price Discrepancy</MenuItem>
            </Select>
          </FormControl>
          <TextField
            label="Specific Details & Evidence"
            multiline
            rows={3}
            fullWidth
            required
            sx={{ mt: 2 }}
            placeholder="Describe what was inconsistent when you inspected the property..."
            value={reportModal.description}
            onChange={(e) => setReportModal({ ...reportModal, description: e.target.value })}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReportModal({ ...reportModal, open: false })}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleReportIssue}>Submit Report</Button>
        </DialogActions>
      </Dialog>

      <Footer />
    </Box>
  );
}

export default PropertyDetail;
