import { useEffect, useMemo, useState } from 'react';
import { Container, Alert, Badge, Button, Card, Col, Form, Row, Table } from 'react-bootstrap';
import { Navigate } from 'react-router-dom';
import LoadingOverlay from '../components/LoadingOverlay';
import ApplicationDecisionModal from '../components/ApplicationDecisionModal';
import { fetchApplications, approveApplication, rejectApplication } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { LoanApplication } from '../types';

function calculateAge(birthDateStr: string | undefined): number {
  if (!birthDateStr) return 0;
  const birthDate = new Date(birthDateStr);
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

function statusLabel(status: string) {
  switch (status) {
    case 'approved': return 'Одобрен';
    case 'paid': return 'Закрыт';
    case 'pending': return 'В ожидании';
    case 'rejected': return 'Отклонён';
    default: return status;
  }
}

function statusVariant(status: string) {
  if (status === 'approved' || status === 'paid') return 'success';
  if (status === 'pending') return 'warning';
  return 'danger';
}

export default function EmployeePendingPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<LoanApplication | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'paid'>('all');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchApplications(user.email)
      .then(setApplications)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return <Navigate to="/auth" replace />;
  if (user.roles?.name !== 'employee') return <Navigate to="/client" replace />;

  const reload = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const apps = await fetchApplications(user.email);
      setApplications(apps);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      await approveApplication(id, user.email);
      await reload();
      setSelectedApplication(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (id: string, reason: string) => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      await rejectApplication(id, user.email, reason);
      await reload();
      setSelectedApplication(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const filteredApplications = useMemo(() => applications.filter((app) => {
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter;
    const search = searchTerm.trim().toLowerCase();
    if (!search) return matchesStatus;
    const clientText = `${app.users?.full_name || ''} ${app.users?.email || ''}`.toLowerCase();
    const purposeText = (app.purpose || '').toLowerCase();
    const amountText = app.amount.toString();
    const statusText = statusLabel(app.status).toLowerCase();
    return matchesStatus && (
      clientText.includes(search) || purposeText.includes(search) || amountText.includes(search) || statusText.includes(search)
    );
  }), [applications, searchTerm, statusFilter]);

  return (
    <Container>
      <LoadingOverlay active={loading} />
      <Card className="p-4 mb-4">
        <h4>Список заявок</h4>
        <p>Нажмите на заявку, чтобы открыть модальное окно с рекомендацией и выбором решения.</p>
        <Row className="gy-3 mt-3">
          <Col xs={12} md={8}>
            <Form.Control
              type="search"
              placeholder="Поиск по клиенту, сумме, цели или статусу"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </Col>
          <Col xs={12} md={4}>
            <Form.Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as any)}>
              <option value="all">Все статусы</option>
              <option value="pending">В ожидании</option>
              <option value="approved">Одобрен</option>
              <option value="rejected">Отклонён</option>
              <option value="paid">Закрыт</option>
            </Form.Select>
          </Col>
        </Row>
      </Card>

      {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}

      <Table hover responsive bordered className="mb-4">
        <thead>
          <tr>
            <th>Дата</th>
            <th>Клиент</th>
            <th>Сумма</th>
            <th>Срок</th>
            <th>Доход</th>
            <th>Возраст</th>
            <th>Статус</th>
          </tr>
        </thead>
        <tbody>
          {filteredApplications.map((app) => (
            <tr key={app.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedApplication(app)}>
              <td>{new Date(app.created_at).toLocaleDateString()}</td>
              <td>{app.users?.full_name || app.users?.email}</td>
              <td>{app.amount.toLocaleString('ru-RU')} ₽</td>
              <td>{app.term_months} мес</td>
              <td>{app.monthly_income.toLocaleString('ru-RU')} ₽</td>
              <td>{calculateAge(app.users?.birth_date)} лет</td>
              <td>
                <Badge bg={statusVariant(app.status)}>
                  {statusLabel(app.status)}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <ApplicationDecisionModal
        show={Boolean(selectedApplication)}
        application={selectedApplication}
        loading={loading}
        onHide={() => setSelectedApplication(null)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </Container>
  );
}
