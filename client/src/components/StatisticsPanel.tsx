import { Card, Col, Row } from 'react-bootstrap';
import type { Statistics } from '../types';

type Props = {
  statistics: Statistics;
};

export default function StatisticsPanel({ statistics }: Props) {
  return (
    <Row className="g-3 mb-4">
      <Col md={3}>
        <Card className="p-3 text-center">
          <h6>Всего заявок</h6>
          <p className="display-6 mb-0">{statistics.totalApplications}</p>
        </Card>
      </Col>
      <Col md={3}>
        <Card className="p-3 text-center">
          <h6>Одобрено</h6>
          <p className="display-6 mb-0">{statistics.approved}</p>
        </Card>
      </Col>
      <Col md={3}>
        <Card className="p-3 text-center">
          <h6>Отклонено</h6>
          <p className="display-6 mb-0">{statistics.rejected}</p>
        </Card>
      </Col>
      <Col md={3}>
        <Card className="p-3 text-center">
          <h6>Средний балл</h6>
          <p className="display-6 mb-0">{statistics.averageScore}</p>
        </Card>
      </Col>
    </Row>
  );
}
