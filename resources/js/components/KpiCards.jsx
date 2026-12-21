import { Badge, Card, Col, Row } from 'react-bootstrap';
import { KPI_DATA } from '../data/mockData';

export default function KpiCards() {
  return (
    <Row xs={1} sm={2} xl={4} className="g-3 mb-4">
      {KPI_DATA.map((item) => (
        <Col key={item.id}>
          <Card className="h-100 border-0 shadow-sm">
            <Card.Body className="d-flex align-items-start justify-content-between gap-3">
              <div>
                <div className="text-body-secondary small mb-1">{item.title}</div>
                <div className="fs-4 fw-bold mb-2">{item.value}</div>
                <Badge
                  bg={item.positive ? 'success-subtle' : 'danger-subtle'}
                  text={item.positive ? 'success-emphasis' : 'danger-emphasis'}
                  className="fw-medium"
                >
                  <i
                    className={`bi ${item.positive ? 'bi-arrow-up-short' : 'bi-arrow-down-short'}`}
                    aria-hidden="true"
                  />
                  {item.change} dari bulan lalu
                </Badge>
              </div>
              <div className={`kpi-icon-box bg-${item.variant}-subtle text-${item.variant}`}>
                <i className={`bi ${item.icon}`} aria-hidden="true" />
              </div>
            </Card.Body>
          </Card>
        </Col>
      ))}
    </Row>
  );
}
