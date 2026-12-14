import React from 'react';
import { Box, Container, Typography, Link, Grid } from '@mui/material';

function Footer() {
  return (
    <Box component="footer" sx={{ bgcolor: 'background.paper', py: 4, mt: 'auto', borderTop: '1px solid rgba(0,0,0,0.06)' }}>
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} md={6}>
            <Typography variant="h6" color="primary.main" fontWeight="bold">
              BhoomiTrust Karnataka
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 500 }}>
              Evidence-based property verification marketplace for Karnataka. Combines registered seller evidence,
              automated consistency checks, physical site inspection, and transparent Land Trust Passports.
            </Typography>
          </Grid>
          <Grid item xs={6} md={3}>
            <Typography variant="subtitle2" fontWeight="bold">
              Legal & Verification
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              • Land Trust Passport (LTP)
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              • DPDP Act 2023 Aligned
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              • PostGIS & OpenStreetMap Data
            </Typography>
          </Grid>
          <Grid item xs={6} md={3}>
            <Typography variant="subtitle2" fontWeight="bold">
              Disclaimers
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
              This platform provides an evidence-based verification workflow and transparent information. It does not replace statutory Sub-Registrar deed registration or legal title guarantee.
            </Typography>
          </Grid>
        </Grid>
        <Box sx={{ borderTop: '1px solid rgba(0,0,0,0.05)', mt: 3, pt: 2, textAlign: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            © {new Date().getFullYear()} BhoomiTrust Karnataka Land Marketplace. Built with OpenStreetMap contributors.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}

export default Footer;
