import React from 'react';
import { Card, CardMedia, CardContent, Typography, Box, Chip } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SquareFootIcon from '@mui/icons-material/SquareFoot';
import VerificationBadge from './VerificationBadge';
import { formatCurrency, formatArea } from '../../utils/formatters';
import { getPropertyImageUrl, handleImageError } from '../../utils/imageHelper';

function PropertyCard({ property, linkPrefix = '/buyer/property' }) {
  const primaryImage =
    property.images && property.images.length > 0
      ? property.images.find((img) => img.isPrimary)?.imageUrl || property.images[0].imageUrl
      : null;

  const displayImageUrl = getPropertyImageUrl(primaryImage, property.propertyType);

  const passportStatus = property.trustPassport?.status;

  return (
    <Card
      component={RouterLink}
      to={`${linkPrefix}/${property.id}`}
      sx={{
        textDecoration: 'none',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
        },
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <CardMedia
          component="img"
          height="190"
          image={displayImageUrl}
          alt={property.title}
          onError={(e) => handleImageError(e, property.propertyType)}
          sx={{ objectFit: 'cover' }}
        />
        <Box sx={{ position: 'absolute', top: 12, left: 12 }}>
          <VerificationBadge status={property.status} passportStatus={passportStatus} />
        </Box>
        <Box sx={{ position: 'absolute', bottom: 8, right: 8 }}>
          <Chip
            label={property.propertyCode}
            size="small"
            sx={{ bgcolor: 'rgba(0,0,0,0.7)', color: 'white', fontWeight: 600, fontSize: '0.7rem' }}
          />
        </Box>
      </Box>

      <CardContent sx={{ flexGrow: 1, p: 2 }}>
        <Typography variant="h6" fontWeight="bold" noWrap sx={{ color: 'text.primary', mb: 0.5 }}>
          {property.title}
        </Typography>

        <Box display="flex" alignItems="center" gap={0.5} sx={{ color: 'text.secondary', mb: 1 }}>
          <LocationOnIcon fontSize="small" color="primary" />
          <Typography variant="body2" noWrap>
            {property.village ? `${property.village}, ` : ''}
            {property.taluk?.name || ''}, {property.district?.name || ''}
          </Typography>
        </Box>

        <Box display="flex" justifyContent="space-between" alignItems="center" sx={{ mt: 1, pt: 1, borderTop: '1px solid rgba(0,0,0,0.06)' }}>
          <Box display="flex" alignItems="center" gap={0.5}>
            <SquareFootIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            <Typography variant="body2" fontWeight="500">
              {formatArea(property.areaEntered, property.areaUnit)}
            </Typography>
          </Box>
          <Typography variant="h6" color="secondary.main" fontWeight="bold">
            {formatCurrency(property.listingPrice)}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default PropertyCard;
