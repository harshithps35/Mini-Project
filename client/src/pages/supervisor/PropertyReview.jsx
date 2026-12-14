import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Typography,
  Paper,
  Box,
  Button,
  Grid,
  Divider,
  Chip,
  Alert,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
} from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import WarningIcon from '@mui/icons-material/Warning';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DashboardLayout from '../../components/layout/DashboardLayout';
import RiskBadge from '../../components/property/RiskBadge';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatCurrency, formatArea, formatDate } from '../../utils/formatters';

function PropertyReview() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Document abstract fields state
  const [abstractData, setAbstractData] = useState({
    areaValue: '',
    areaUnit: 'SQ_FT',
    surveyNumber: '',
    ownerNames: '',
    date: '2024-01-15',
  });
  const [selectedDocVersionId, setSelectedDocVersionId] = useState('');

  const loadProperty = async () => {
    try {
      const res = await api.get(`/verification/property/${id}`);
      const prop = res.data.data;
      setProperty(prop);

      // Pre-select first document version if available
      if (prop.documents && prop.documents.length > 0 && prop.documents[0].versions.length > 0) {
        const firstVer = prop.documents[0].versions[0];
        setSelectedDocVersionId(firstVer.id);
        if (firstVer.abstract?.fields) {
          const f = firstVer.abstract.fields;
          setAbstractData({
            areaValue: f.area?.value || '',
            areaUnit: f.area?.unit || 'SQ_FT',
            surveyNumber: f.surveyNumber?.value || '',
            ownerNames: Array.isArray(f.ownerNames?.value) ? f.ownerNames.value.join(', ') : '',
            date: f.date?.value || '2024-01-15',
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProperty();
  }, [id]);

  const handleSaveAbstract = async () => {
    if (!selectedDocVersionId) return;
    try {
      const owners = abstractData.ownerNames
        ? abstractData.ownerNames.split(',').map((s) => s.trim())
        : [];

      const payload = {
        fields: {
          area: { value: Number(abstractData.areaValue), unit: abstractData.areaUnit, source: 'manual' },
          surveyNumber: { value: abstractData.surveyNumber, source: 'manual' },
          ownerNames: { value: owners, source: 'manual' },
          date: { value: abstractData.date, source: 'manual' },
        },
      };

      const res = await api.put(`/verification/documents/${selectedDocVersionId}/abstract`, payload);
      setActionMsg('Abstract keyed and consistency analysis complete! Check raised flags below.');
      loadProperty();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleResolveFlag = async (flagId) => {
    try {
      await api.put(`/verification/flags/${flagId}/resolve`);
      setActionMsg('Flag resolved.');
      loadProperty();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  const handleReviewDecision = async (decision) => {
    setSubmitting(true);
    try {
      await api.post(`/verification/property/${id}/review`, {
        decision,
        remarks,
      });
      setActionMsg(`Review submitted: Property transitioned to ${decision}.`);
      setTimeout(() => navigate('/supervisor/queue'), 1200);
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading property review workspace..." /></DashboardLayout>;
  if (!property) return <DashboardLayout><Alert severity="error">Property not found</Alert></DashboardLayout>;

  const latestRisk = property.riskAssessments?.[0];
  const allFlags = property.verifications?.flatMap((v) => v.flags) || [];
  const latestInspection = property.inspections?.[0];

  return (
    <DashboardLayout>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Box display="flex" alignItems="center" gap={1.5}>
            <Typography variant="h4" fontWeight="bold">
              Review: {property.propertyCode}
            </Typography>
            <StatusBadge status={property.status} />
            <RiskBadge level={property.riskLevel} />
          </Box>
          <Typography variant="body2" color="text.secondary">
            {property.title} • {property.taluk?.name}, {property.district?.name}
          </Typography>
        </Box>
        <Box display="flex" gap={1}>
          <Button
            component={RouterLink}
            to={`/supervisor/inspect/${property.id}`}
            variant="outlined"
            color="secondary"
            startIcon={<AssignmentIcon />}
          >
            {latestInspection ? 'Open Field Inspection' : 'Schedule Inspection'}
          </Button>
        </Box>
      </Box>

      {actionMsg && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setActionMsg('')}>{actionMsg}</Alert>}

      {/* Categorical Risk Assessment Card (No numeric score exposed per §15) */}
      {latestRisk && (
        <Paper elevation={1} sx={{ p: 3, mb: 4, borderRadius: 2, bgcolor: 'rgba(0,0,0,0.01)', border: '1px solid rgba(0,0,0,0.08)' }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
            <Box display="flex" alignItems="center" gap={1}>
              <WarningIcon color={latestRisk.overallLevel === 'CRITICAL' ? 'error' : 'secondary'} />
              <Typography variant="subtitle1" fontWeight="bold">
                Categorical Risk Assessment: {latestRisk.overallLevel}
              </Typography>
            </Box>
            <Chip label={`Cycle ${latestRisk.cycle}`} size="small" />
          </Box>

          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Primary Risk Signals:
              </Typography>
              {latestRisk.primaryReasons && latestRisk.primaryReasons.length > 0 ? (
                latestRisk.primaryReasons.map((r, i) => (
                  <Typography key={i} variant="caption" color="text.secondary" display="block">
                    • {r}
                  </Typography>
                ))
              ) : (
                <Typography variant="caption" color="text.secondary">None detected</Typography>
              )}
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
                Mandatory Operational Actions:
              </Typography>
              {latestRisk.mandatoryActions && latestRisk.mandatoryActions.length > 0 ? (
                latestRisk.mandatoryActions.map((a, i) => (
                  <Typography key={i} variant="caption" color="error.main" fontWeight="600" display="block">
                    • {a.replace(/_/g, ' ')}
                  </Typography>
                ))
              ) : (
                <Typography variant="caption" color="text.secondary">Standard review workflow</Typography>
              )}
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Main Review Grid */}
      <Grid container spacing={3}>
        {/* Left Col: Documents & Abstract Entry */}
        <Grid item xs={12} md={7}>
          <Paper elevation={1} sx={{ p: 3, borderRadius: 2, mb: 3 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              1. Title Documents & Abstract Form
            </Typography>
            <Typography variant="caption" color="text.secondary" paragraph>
              Review uploaded deeds and key document fields for automated consistency check against seller declaration.
            </Typography>

            <FormControl fullWidth size="small" sx={{ mb: 2 }}>
              <InputLabel>Select Document Version to Key</InputLabel>
              <Select
                value={selectedDocVersionId}
                label="Select Document Version to Key"
                onChange={(e) => setSelectedDocVersionId(e.target.value)}
              >
                {property.documents?.map((d) =>
                  d.versions?.map((v) => (
                    <MenuItem key={v.id} value={v.id}>
                      {d.docType.replace(/_/g, ' ')} (v{v.version}) - {v.fileName}
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>

            {/* Document preview links */}
            <Box mb={3} display="flex" gap={1} flexWrap="wrap">
              {property.documents?.map((d) =>
                d.versions?.map((v) => (
                  <Button
                    key={v.id}
                    size="small"
                    variant="outlined"
                    component="a"
                    href={`/api/documents/download/${encodeURIComponent(v.fileUrl)}`}
                    target="_blank"
                  >
                    View {d.docType} (v{v.version})
                  </Button>
                ))
              )}
            </Box>

            <Divider sx={{ my: 2 }} />

            <Typography variant="subtitle2" fontWeight="bold" gutterBottom>
              Key Document Abstract Fields:
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  label="Area Mentioned in Document"
                  type="number"
                  fullWidth
                  size="small"
                  value={abstractData.areaValue}
                  onChange={(e) => setAbstractData({ ...abstractData, areaValue: e.target.value })}
                />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>Unit</InputLabel>
                  <Select
                    value={abstractData.areaUnit}
                    label="Unit"
                    onChange={(e) => setAbstractData({ ...abstractData, areaUnit: e.target.value })}
                  >
                    <MenuItem value="SQ_FT">Square Feet</MenuItem>
                    <MenuItem value="SQ_M">Square Meters</MenuItem>
                    <MenuItem value="GUNTA">Gunta</MenuItem>
                    <MenuItem value="ACRE">Acre</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Survey Number in Document"
                  fullWidth
                  size="small"
                  value={abstractData.surveyNumber}
                  onChange={(e) => setAbstractData({ ...abstractData, surveyNumber: e.target.value })}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Owner Names in Document"
                  placeholder="Comma separated"
                  fullWidth
                  size="small"
                  value={abstractData.ownerNames}
                  onChange={(e) => setAbstractData({ ...abstractData, ownerNames: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <Button variant="contained" color="secondary" onClick={handleSaveAbstract}>
                  Key Abstract & Cross-Check Consistency
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Consistency Flags */}
          <Paper elevation={1} sx={{ p: 3, borderRadius: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              2. Discrepancy & Consistency Flags ({allFlags.length})
            </Typography>
            {allFlags.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No active flags raised.
              </Typography>
            ) : (
              allFlags.map((f) => (
                <Card key={f.id} variant="outlined" sx={{ mb: 1.5, borderColor: f.resolved ? 'success.main' : 'error.main' }}>
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Box display="flex" justifyContent="space-between" alignItems="center">
                      <Chip
                        label={f.flagType.replace(/_/g, ' ')}
                        color={f.severity === 'CRITICAL' ? 'error' : f.severity === 'HIGH' ? 'secondary' : 'warning'}
                        size="small"
                      />
                      <Chip label={f.resolved ? 'RESOLVED' : 'UNRESOLVED'} size="small" color={f.resolved ? 'success' : 'error'} />
                    </Box>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {f.description}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Expected: {f.expected} | Document Actual: {f.actual}
                    </Typography>
                    {!f.resolved && (
                      <Button
                        size="small"
                        color="success"
                        sx={{ mt: 1 }}
                        onClick={() => handleResolveFlag(f.id)}
                      >
                        Mark as Resolved
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </Paper>
        </Grid>

        {/* Right Col: Property Declaration & Decision Panel */}
        <Grid item xs={12} md={5}>
          <Paper elevation={1} sx={{ p: 3, borderRadius: 2, mb: 3 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Declared Listing Values
            </Typography>
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary" display="block">Declared Area</Typography>
              <Typography variant="body1" fontWeight="600">{property.areaEntered} {property.areaUnit} ({property.areaInSqFt} sq.ft)</Typography>
            </Box>
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary" display="block">Declared Registered Owners</Typography>
              <Typography variant="body1" fontWeight="600">{Array.isArray(property.registeredOwnerNames) ? property.registeredOwnerNames.join(', ') : property.registeredOwnerNames}</Typography>
            </Box>
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary" display="block">Declared Survey / Khata</Typography>
              <Typography variant="body1" fontWeight="600">Survey: {property.surveyNumber || 'N/A'} | Khata: {property.khataNumber || 'N/A'} ({property.khataType})</Typography>
            </Box>
            <Box mb={2}>
              <Typography variant="caption" color="text.secondary" display="block">Listing Price</Typography>
              <Typography variant="h6" color="secondary.main" fontWeight="bold">{formatCurrency(property.listingPrice)}</Typography>
            </Box>
          </Paper>

          {/* Decision Box */}
          <Paper elevation={2} sx={{ p: 3, borderRadius: 2, borderTop: '4px solid #1B5E20' }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              3. Verification Decision & Sign-Off
            </Typography>
            <TextField
              label="Supervisor Remarks & Audit Justification"
              multiline
              rows={3}
              fullWidth
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="State rationale for approval, required corrections, or rejection..."
              sx={{ mb: 3 }}
            />

            <Box display="flex" flexDirection="column" gap={1.5}>
              <Button
                variant="contained"
                color="success"
                size="large"
                disabled={submitting}
                onClick={() => handleReviewDecision('VERIFIED')}
              >
                Approve & Generate Trust Passport
              </Button>
              <Button
                variant="contained"
                color="warning"
                disabled={submitting}
                onClick={() => handleReviewDecision('CORRECTION_REQUIRED')}
              >
                Request Seller Correction
              </Button>
              <Button
                variant="outlined"
                color="error"
                disabled={submitting}
                onClick={() => handleReviewDecision('REJECTED')}
              >
                Reject Listing
              </Button>
            </Box>
          </Paper>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}

export default PropertyReview;
