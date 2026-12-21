export const NAV_ITEMS = [
  { id: 'overview', label: 'Ringkasan', icon: 'bi-grid-1x2-fill' },
  { id: 'analytics', label: 'Analitik', icon: 'bi-graph-up-arrow' },
  { id: 'orders', label: 'Pesanan', icon: 'bi-bag-check-fill' },
  { id: 'customers', label: 'Pelanggan', icon: 'bi-people-fill' },
  { id: 'settings', label: 'Pengaturan', icon: 'bi-gear-fill' },
];

export const KPI_DATA = [
  {
    id: 'revenue',
    title: 'Total Pendapatan',
    value: 'Rp 128,4 Jt',
    change: '+14,2%',
    positive: true,
    icon: 'bi-currency-dollar',
    variant: 'primary',
  },
  {
    id: 'orders',
    title: 'Pesanan Aktif',
    value: '1.284',
    change: '+8,6%',
    positive: true,
    icon: 'bi-cart-check',
    variant: 'success',
  },
  {
    id: 'customers',
    title: 'Pelanggan Baru',
    value: '342',
    change: '+5,1%',
    positive: true,
    icon: 'bi-person-plus',
    variant: 'info',
  },
  {
    id: 'conversion',
    title: 'Tingkat Konversi',
    value: '3,84%',
    change: '-0,4%',
    positive: false,
    icon: 'bi-percent',
    variant: 'warning',
  },
];

export const MONTHLY_REVENUE = {
  labels: ['Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov'],
  revenue: [82, 91, 88, 105, 118, 128.4],
  expenses: [45, 48, 46, 52, 56, 59],
};

export const CATEGORY_SALES = {
  labels: ['Elektronik', 'Fashion', 'Kesehatan', 'Rumah Tangga'],
  values: [42, 28, 18, 12],
};

export const RECENT_ORDERS = [
  {
    id: '#ORD-9041',
    customer: 'Budi Santoso',
    product: 'Laptop Pro 14"',
    date: '22 Nov 2026',
    amount: 'Rp 18.500.000',
    status: 'Selesai',
  },
  {
    id: '#ORD-9040',
    customer: 'Siti Rahma',
    product: 'Headphone Wireless',
    date: '22 Nov 2026',
    amount: 'Rp 1.450.000',
    status: 'Diproses',
  },
  {
    id: '#ORD-9039',
    customer: 'Andi Wijaya',
    product: 'Monitor 27" 4K',
    date: '21 Nov 2026',
    amount: 'Rp 5.200.000',
    status: 'Dikirim',
  },
  {
    id: '#ORD-9038',
    customer: 'Dewi Lestari',
    product: 'Keyboard Mekanik',
    date: '21 Nov 2026',
    amount: 'Rp 980.000',
    status: 'Selesai',
  },
  {
    id: '#ORD-9037',
    customer: 'Rizky Pratama',
    product: 'Smartwatch Series 5',
    date: '20 Nov 2026',
    amount: 'Rp 3.150.000',
    status: 'Dibatalkan',
  },
  {
    id: '#ORD-9036',
    customer: 'Nadia Putri',
    product: 'Kursi Ergonomis',
    date: '19 Nov 2026',
    amount: 'Rp 2.750.000',
    status: 'Selesai',
  },
];
