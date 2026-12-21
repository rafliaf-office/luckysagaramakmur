import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Card, Col, Row } from 'react-bootstrap';
import { Bar, Doughnut } from 'react-chartjs-2';
import { CATEGORY_SALES, MONTHLY_REVENUE } from '../data/mockData';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export default function RevenueChart() {
  const barData = {
    labels: MONTHLY_REVENUE.labels,
    datasets: [
      {
        label: 'Pendapatan (Juta Rp)',
        data: MONTHLY_REVENUE.revenue,
        backgroundColor: 'rgba(13, 110, 253, 0.85)',
        borderRadius: 6,
      },
      {
        label: 'Pengeluaran (Juta Rp)',
        data: MONTHLY_REVENUE.expenses,
        backgroundColor: 'rgba(108, 117, 125, 0.45)',
        borderRadius: 6,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
    },
    scales: {
      y: { beginAtZero: true },
    },
  };

  const doughnutData = {
    labels: CATEGORY_SALES.labels,
    datasets: [
      {
        data: CATEGORY_SALES.values,
        backgroundColor: ['#0d6efd', '#198754', '#0dcaf0', '#ffc107'],
        borderWidth: 0,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
    },
  };

  return (
    <Row className="g-3 mb-4">
      <Col lg={8}>
        <Card className="h-100 border-0 shadow-sm">
          <Card.Header className="bg-transparent border-0 pt-3 pb-0">
            <Card.Title as="h2" className="h6 fw-semibold mb-0">
              Pendapatan vs Pengeluaran (6 Bulan Terakhir)
            </Card.Title>
          </Card.Header>
          <Card.Body style={{ height: '300px' }}>
            <Bar data={barData} options={barOptions} />
          </Card.Body>
        </Card>
      </Col>

      <Col lg={4}>
        <Card className="h-100 border-0 shadow-sm">
          <Card.Header className="bg-transparent border-0 pt-3 pb-0">
            <Card.Title as="h2" className="h6 fw-semibold mb-0">
              Distribusi Kategori (%)
            </Card.Title>
          </Card.Header>
          <Card.Body style={{ height: '300px' }}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}
