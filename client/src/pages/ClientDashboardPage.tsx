import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, ListGroup, Row } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';
import ApplicationsTable from '../components/ApplicationsTable';
import LoadingOverlay from '../components/LoadingOverlay';
import PaymentModal from '../components/PaymentModal';
import { fetchApplications, makePayment } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { LoanApplication } from '../types';

function getTotalPaid(application: LoanApplication) {
  return application.loan_payments?.reduce((sum, payment) => sum + payment.payment_amount, 0) ?? 0;
}

export default function ClientDashboardPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPaymentApplication, setSelectedPaymentApplication] = useState<LoanApplication | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchApplications(user.email)
      .then(setApplications)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return <Navigate to="/auth" replace />;
  if (user.roles?.name !== 'client') return <Navigate to="/employee" replace />;

  const approvedApps = applications.filter((app) => app.status === 'approved');
  const creditApplications = applications.filter((app) => app.status === 'approved' || app.status === 'paid');
  const visibleApplications = applications.filter((app) => app.status !== 'approved' && app.status !== 'paid');
  const pendingCount = applications.filter((app) => app.status === 'pending').length;
  const activeBalance = approvedApps.reduce((sum, app) => sum + Math.max(0, app.amount - getTotalPaid(app)), 0);
  const nextPayment = approvedApps.map((app) => {
    const paidCount = app.loan_payments?.length ?? 0;
    const remainingMonths = Math.max(1, app.recommended_term - paidCount);
    return {
      id: app.id,
      payment: Number((app.recommended_amount / app.recommended_term).toFixed(2)),
      remainingMonths,
      remainingBalance: Math.max(0, app.amount - getTotalPaid(app)),
      purpose: app.purpose
    };
  }).sort((a, b) => a.remainingBalance - b.remainingBalance)[0];

  const statusSummary = useMemo(() => ({
    total: applications.length,
    pending: pendingCount,
    approved: approvedApps.length,
    rejected: applications.filter((app) => app.status === 'rejected').length,
    paid: applications.filter((app) => app.status === 'paid').length
  }), [applications, pendingCount, approvedApps.length]);

  const handleOpenPaymentModal = (application: LoanApplication) => {
    setSelectedPaymentApplication(application);
  };

  const handleClosePaymentModal = () => {
    setSelectedPaymentApplication(null);
  };

  const handlePaymentSubmit = async (amount: number) => {
    if (!selectedPaymentApplication || amount <= 0) return;
    setLoading(true);
    setError(null);
    try {
      await makePayment(selectedPaymentApplication.id, amount);
      if (user) {
        const nextApplications = await fetchApplications(user.email);
        setApplications(nextApplications);
      }
      setSelectedPaymentApplication(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <LoadingOverlay active={loading} />

      <Row className="g-3 mb-4">
        <Col md={8}>
          <Card className="p-4 h-100">
            <h4>Личный кабинет</h4>
            <p>Здесь отображаются текущие кредиты, ближайшие платежи и общая задолженность.</p>
            <p>Вы можете перейти к новой заявке или вернуться к истории кредитов.</p>
            <div className="d-flex gap-2 flex-wrap mt-3">
              <Link to="/client/apply" className="btn btn-primary">Подать новую заявку</Link>
              <Link to="/client/payments" className="btn btn-outline-primary">История выплат</Link>
              <Link to="/client" className="btn btn-outline-secondary">Обновить</Link>
            </div>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="p-4 h-100">
            <h6>Пользователь</h6>
            <p className="mb-1"><strong>{user.full_name}</strong></p>
            <p className="mb-1">Email: {user.email}</p>
            <p className="mb-0">Роль: клиент</p>
          </Card>
        </Col>
      </Row>

      {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}

      <Row className="g-3 mb-4">
        <Col md={3}>
          <Card className="p-3 text-center">
            <h6>Заявок всего</h6>
            <p className="display-6 mb-0">{statusSummary.total}</p>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="p-3 text-center">
            <h6>Ожидают решения</h6>
            <p className="display-6 mb-0">{statusSummary.pending}</p>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="p-3 text-center">
            <h6>Одобрено</h6>
            <p className="display-6 mb-0">{statusSummary.approved}</p>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="p-3 text-center">
            <h6>Остаток долга</h6>
            <p className="display-6 mb-0">{Math.round(activeBalance).toLocaleString('ru-RU')} ₽</p>
          </Card>
        </Col>
      </Row>

      <Card className="p-4 mb-4">
        <h5>Ближайшие платежи</h5>
        {nextPayment ? (
          <ListGroup variant="flush">
            <ListGroup.Item>
              <strong>Платёж:</strong> {nextPayment.payment.toLocaleString('ru-RU')} ₽
            </ListGroup.Item>
            <ListGroup.Item>
              <strong>Остаток:</strong> {Math.round(nextPayment.remainingBalance).toLocaleString('ru-RU')} ₽
            </ListGroup.Item>
            <ListGroup.Item>
              <strong>Осталось месяцев:</strong> {nextPayment.remainingMonths}
            </ListGroup.Item>
            <ListGroup.Item>
              <strong>Цель:</strong> {nextPayment.purpose}
            </ListGroup.Item>
          </ListGroup>
        ) : (
          <p>У вас пока нет одобренных кредитов.</p>
        )}
      </Card>

      <Card className="p-4 mb-4">
        <h5>Кредиты</h5>
        {creditApplications.length > 0 ? (
          <Row xs={1} md={2} className="g-3">
            {creditApplications.map((app) => {
              const paidTotal = getTotalPaid(app);
              const monthlyPayment = app.recommended_term > 0 ? Number((app.recommended_amount / app.recommended_term).toFixed(2)) : 0;
              const remainingBalance = Math.max(0, app.amount - paidTotal);
              return (
                <Col key={app.id}>
                  <Card className="h-100">
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start mb-3">
                        <div>
                          <h6 className="mb-1">{app.purpose || 'Кредит по заявке'}</h6>
                          <div className="text-muted">{app.amount.toLocaleString('ru-RU')} ₽ / {app.recommended_term} мес</div>
                        </div>
                        <Badge bg={app.status === 'paid' ? 'secondary' : 'success'}>{app.status === 'paid' ? 'Закрыт' : 'Одобрен'}</Badge>
                      </div>
                      <ListGroup variant="flush">
                        <ListGroup.Item><strong>Ежемесячный платёж:</strong> {monthlyPayment.toLocaleString('ru-RU')} ₽</ListGroup.Item>
                        <ListGroup.Item><strong>Оплачено:</strong> {paidTotal.toLocaleString('ru-RU')} ₽</ListGroup.Item>
                        <ListGroup.Item><strong>Остаток:</strong> {remainingBalance.toLocaleString('ru-RU')} ₽</ListGroup.Item>
                      </ListGroup>
                      {app.status === 'approved' ? (
                        <Button className="mt-3" variant="primary" onClick={() => handleOpenPaymentModal(app)}>Оплатить кредит</Button>
                      ) : (
                        <div className="mt-3 text-success">Кредит полностью погашен</div>
                      )}
                    </Card.Body>
                  </Card>
                </Col>
              );
            })}
          </Row>
        ) : (
          <p className="mb-0">Пока нет одобренных или закрытых кредитов.</p>
        )}
      </Card>

      <Card className="p-4">
        <h5>Список заявок</h5>
        {visibleApplications.length > 0 ? (
          <ApplicationsTable
            applications={visibleApplications}
            role="client"
            onPay={handleOpenPaymentModal}
          />
        ) : (
          <p className="mb-0">Нет заявок для отображения. Одобренные заявки показываются в разделе кредитов.</p>
        )}
      </Card>
      <PaymentModal
        show={Boolean(selectedPaymentApplication)}
        application={selectedPaymentApplication}
        loading={loading}
        onHide={handleClosePaymentModal}
        onSubmit={handlePaymentSubmit}
      />
    </Container>
  );
}
