import React from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Paper,
} from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import LocationCityIcon from '@mui/icons-material/LocationCity';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import SecurityIcon from '@mui/icons-material/Security';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';

function Home() {
  const pillars = [
    {
      title: 'Physical + Digital',
      desc: 'Combines verified seller deed uploads, automated cross-checks, and on-ground GPS-validated physical site inspection.',
      icon: <AssignmentTurnedInIcon fontSize="large" color="primary" />,
    },
    {
      title: 'Continuous Trust',
      desc: 'Verification is never static. Versioned Trust Passports track component freshness (Legal, Field, GIS) over time.',
      icon: <HistoryToggleOffIcon fontSize="large" color="secondary" />,
    },
    {
      title: 'Location Intelligence',
      desc: 'Shows what living near the plot looks like with straight-line distance to nearby hospitals, schools, and transit.',
      icon: <LocationCityIcon fontSize="large" color="primary" />,
    },
    {
      title: 'Auditable & Tamper-Proof',
      desc: 'Every supervisor review and verification decision is secured in an append-only, SHA-256 hash-chained audit trail.',
      icon: <SecurityIcon fontSize="large" color="secondary" />,
    },
  ];

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      {/* Hero Section */}
      <Box
        sx={{
          bgcolor: 'primary.main',
          color: 'white',
          py: { xs: 8, md: 12 },
          backgroundImage: 'linear-gradient(135deg, #1B5E20 0%, #003300 100%)',
          textAlign: 'center',
        }}
      >
        <Container maxWidth="md">
          <Typography variant="overline" sx={{ letterSpacing: 2, color: 'secondary.light', fontWeight: 'bold' }}>
            KARNATAKA'S TRUSTED LAND MARKETPLACE
          </Typography>
          <Typography variant="h2" fontWeight="800" sx={{ mt: 1, mb: 2, fontSize: { xs: '2.4rem', md: '3.6rem' } }}>
            Trust Before Transaction
          </Typography>
          <Typography variant="h6" sx={{ opacity: 0.9, mb: 4, fontWeight: 400 }}>
            Every plot verified with seller deeds, automated consistency cross-checks, physical site inspection,
            and an authentic, verifiable <strong>Land Trust Passport</strong>.
          </Typography>
          <Box display="flex" justifyContent="center" gap={2} flexWrap="wrap">
            <Button
              component={RouterLink}
              to="/buyer"
              variant="contained"
              color="secondary"
              size="large"
              sx={{ px: 4, py: 1.5, fontSize: '1rem' }}
            >
              Explore Verified Plots
            </Button>
            <Button
              component={RouterLink}
              to="/seller"
              variant="outlined"
              color="inherit"
              size="large"
              sx={{ px: 4, py: 1.5, fontSize: '1rem', borderColor: 'white' }}
            >
              List & Verify Land
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Four Pillars */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Box textAlign="center" mb={6}>
          <Typography variant="overline" color="primary.main" fontWeight="bold">
            ARCHITECTURAL FOUNDATION
          </Typography>
          <Typography variant="h4" fontWeight="bold">
            The 4 Pillars of Property Trust
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {pillars.map((p, idx) => (
            <Grid item xs={12} sm={6} md={3} key={idx}>
              <Card sx={{ height: '100%', borderRadius: 3, p: 1, textAlign: 'center' }} elevation={2}>
                <CardContent>
                  <Box mb={2}>{p.icon}</Box>
                  <Typography variant="h6" fontWeight="bold" gutterBottom>
                    {p.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {p.desc}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Three Portals Showcase */}
      <Box sx={{ bgcolor: 'background.paper', py: 8, borderTop: '1px solid #eee' }}>
        <Container maxWidth="lg">
          <Box textAlign="center" mb={5}>
            <Typography variant="h4" fontWeight="bold">
              Three Unified Portals
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Role-tailored experiences for landowners, verification supervisors, and property buyers.
            </Typography>
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, height: '100%' }}>
                <Typography variant="h6" color="primary.main" fontWeight="bold" gutterBottom>
                  🧑‍🌾 Seller Portal
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Upload land parcel with Karnataka survey/khata numbers, attach registered deeds, and submit for automated and field verification.
                </Typography>
                <Button component={RouterLink} to="/seller" size="small" variant="outlined">
                  Go to Seller Dashboard
                </Button>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, height: '100%' }}>
                <Typography variant="h6" color="secondary.main" fontWeight="bold" gutterBottom>
                  👮 Supervisor Portal
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Risk-prioritized verification queue. Key document abstracts, run consistency checks, schedule physical inspections, and issue passports.
                </Typography>
                <Button component={RouterLink} to="/supervisor" size="small" variant="outlined" color="secondary">
                  Go to Verification Queue
                </Button>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 3, height: '100%' }}>
                <Typography variant="h6" color="primary.main" fontWeight="bold" gutterBottom>
                  🔍 Buyer Portal
                </Typography>
                <Typography variant="body2" color="text.secondary" paragraph>
                  Search verified properties across 31 Karnataka districts. View Land Trust Passports, check nearby amenities, and book site visits.
                </Typography>
                <Button component={RouterLink} to="/buyer" size="small" variant="outlined">
                  Search Properties
                </Button>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
}

export default Home;
