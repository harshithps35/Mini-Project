import React, { useState, useEffect } from 'react';
import {
  Typography,
  Paper,
  Box,
  Divider,
  TextField,
  Button,
  List,
  ListItem,
  Chip,
  Alert,
} from '@mui/material';
import DashboardLayout from '../../components/layout/DashboardLayout';
import Loader from '../../components/common/Loader';
import api from '../../services/api';
import { formatDate } from '../../utils/formatters';

function Enquiries() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [replies, setReplies] = useState({});
  const [msg, setMsg] = useState('');

  const loadEnquiries = async () => {
    try {
      const res = await api.get('/seller/enquiries');
      setEnquiries(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEnquiries();
  }, []);

  const handleReply = async (enquiryId) => {
    try {
      await api.put(`/seller/enquiries/${enquiryId}/reply`, {
        reply: replies[enquiryId] || '',
      });
      setMsg('Reply sent successfully.');
      loadEnquiries();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  if (loading) return <DashboardLayout><Loader message="Loading enquiries..." /></DashboardLayout>;

  return (
    <DashboardLayout>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Buyer Enquiries
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Questions sent by prospective buyers regarding your listed parcels
      </Typography>

      {msg && <Alert severity="success" sx={{ mb: 3 }} onClose={() => setMsg('')}>{msg}</Alert>}

      {enquiries.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <Typography variant="body1" color="text.secondary">
            No buyer enquiries received yet.
          </Typography>
        </Paper>
      ) : (
        <List>
          {enquiries.map((enq) => (
            <Paper key={enq.id} sx={{ p: 3, mb: 3, borderRadius: 2 }} elevation={1}>
              <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap">
                <Box>
                  <Typography variant="subtitle1" fontWeight="bold">
                    {enq.property?.title} ({enq.property?.propertyCode})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    From: {enq.sender?.fullName} • {formatDate(enq.createdAt)}
                  </Typography>
                </Box>
                <Chip
                  label={enq.reply ? 'Replied' : 'Pending Response'}
                  color={enq.reply ? 'success' : 'warning'}
                  size="small"
                />
              </Box>

              <Box my={2} p={2} bgcolor="background.default" borderRadius={2}>
                <Typography variant="body1">"{enq.message}"</Typography>
              </Box>

              {enq.reply ? (
                <Box mt={2} pl={2} borderLeft="3px solid" borderColor="primary.main">
                  <Typography variant="caption" color="primary.main" fontWeight="bold">
                    Your Response ({formatDate(enq.repliedAt)}):
                  </Typography>
                  <Typography variant="body2">{enq.reply}</Typography>
                </Box>
              ) : (
                <Box mt={2}>
                  <TextField
                    placeholder="Type your response to the buyer..."
                    multiline
                    rows={2}
                    fullWidth
                    size="small"
                    value={replies[enq.id] || ''}
                    onChange={(e) => setReplies({ ...replies, [enq.id]: e.target.value })}
                  />
                  <Button
                    variant="contained"
                    size="small"
                    sx={{ mt: 1 }}
                    onClick={() => handleReply(enq.id)}
                  >
                    Send Reply
                  </Button>
                </Box>
              )}
            </Paper>
          ))}
        </List>
      )}
    </DashboardLayout>
  );
}

export default Enquiries;
