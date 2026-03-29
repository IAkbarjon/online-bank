import { useEffect, useMemo, useState } from 'react';
import { Container, Alert, Card, Row, Col, Button, ListGroup } from 'react-bootstrap';

function statusLabel(status: string) {
  switch (status) {
    case 'approved': return 'Одобрен';
    case 'paid': return 'Закрыт';
    case 'pending': return 'В ожидании';
    case 'rejected': return 'Отклонён';
    default: return status;
  }
}
import { Link, Navigate } from 'react-router-dom';
import StatisticsPanel from '../components/StatisticsPanel';
import LoadingOverlay from '../components/LoadingOverlay';
import { fetchApplications, fetchStatistics } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { LoanApplication, Statistics } from '../types';

export default function EmployeeDashboardPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [statistics, setStatistics] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([fetchApplications(user.email), fetchStatistics()])
      .then(([apps, stats]) => {
        setApplications(apps);
        setStatistics(stats);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return <Navigate to="/auth" replace />;
  if (user.roles?.name !== 'employee') return <Navigate to="/client" replace />;

  const pendingRequests = useMemo(
    () => applications.filter((app) => app.status === 'pending'),
    [applications]
  );

  const recentApplications = useMemo(
    () => applications.slice(0, 4),
    [applications]
  );

  return (
    <Container>
      <LoadingOverlay active={loading} />

      <Row className="g-3 mb-4">
        <Col md={8}>
          <Card className="p-4 h-100">
            <h4>Рабочая панель сотрудника</h4>
            <p>Здесь вы видите ключевые метрики и переходите к списку ожидающих заявок.</p>
            <div className="d-flex gap-2 mt-3">
              <Link to="/employee/pending" className="btn btn-primary">Смотреть ожидания</Link>
              <Link to="/employee" className="btn btn-outline-secondary">Обновить</Link>
            </div>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="p-4 h-100">
            <h6>Пользователь</h6>
            <p className="mb-1"><strong>{user.full_name}</strong></p>
            <p className="mb-1">Email: {user.email}</p>
            <p className="mb-0">Роль: сотрудник</p>
          </Card>
        </Col>
      </Row>

      {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}
      {statistics && <StatisticsPanel statistics={statistics} />}

      <Card className="p-4 mb-4">
        <h5>Ожидающих заявок</h5>
        <p>Всего заявок в ожидании: <strong>{pendingRequests.length}</strong>.</p>
          <Link to="/employee/pending" className="btn btn-outline-primary">Перейти к рассмотрению</Link>
        <h5>Последние заявки</h5>
        <ListGroup variant="flush">
          {recentApplications.length ? (
            recentApplications.map((app) => (
              <ListGroup.Item key={app.id}>
                <div className="d-flex justify-content-between">
                  <div>
                    <strong>{app.users?.full_name || app.users?.email}</strong><br />
                    {app.amount.toLocaleString('ru-RU')} ₽ на {app.term_months} мес — {statusLabel(app.status)}
                  </div>
                  <div>{app.score} балл(ов)</div>
                </div>
              </ListGroup.Item>
            ))
          ) : (
            <ListGroup.Item>Нет заявок для просмотра.</ListGroup.Item>
          )}
        </ListGroup>
      </Card>
    </Container>
  );
}
