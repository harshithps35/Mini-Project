import React from 'react';
import { Container, Typography, Button, Box } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

function NotFound() {
  return (
    <Container maxWidth="sm" sx={{ py: 12, textAlign: 'center' }}>
      <Typography variant="h1" color="primary" fontWeight="bold">
        404
      </Typography>
      <Typography variant="h5" fontWeight="bold" gutterBottom>
        Page Not Found
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        The requested page does not exist or may have been relocated.
      </Typography>
      <Box mt={3}>
        <Button component={RouterLink} to="/" variant="contained" color="primary">
          Back to Home
        </Button>
      </Box>
    </Container>
  );
}

export default NotFound;
