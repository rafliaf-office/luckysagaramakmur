export function formatNumber(value, decimals = 0) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) {
    return '0';
  }
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatQty(value, maxDecimals = 3) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) {
    return '0';
  }
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(num);
}

export function formatIdr(value) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) {
    return 'Rp 0';
  }
  return `Rp ${new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)}`;
}

export function isPulpProfile(profile) {
  const code = String(profile?.code || '').toUpperCase();
  const name = String(profile?.name || '').toUpperCase();
  return code.includes('PULP') || name.includes('PULP');
}

export function getTonnageUnit(profile) {
  return isPulpProfile(profile) ? 'ADMT' : 'MT';
}
