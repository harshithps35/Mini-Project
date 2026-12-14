export function formatCurrency(amount) {
  if (amount === null || amount === undefined) return '₹0';
  const num = Number(amount);
  if (isNaN(num)) return '₹0';

  if (num >= 10000000) {
    return `₹${(num / 10000000).toFixed(2)} Cr`;
  }
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(2)} L`;
  }
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatArea(area, unit = 'SQ_FT') {
  if (!area) return '0 sq.ft';
  const labels = {
    SQ_FT: 'sq.ft',
    SQ_M: 'sq.m',
    GUNTA: 'Gunta',
    ACRE: 'Acre',
    CENT: 'Cent',
  };
  return `${Number(area).toLocaleString()} ${labels[unit] || unit}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
