import { useEffect, useState } from 'react';
import { Accordion, Alert, Badge, Button, Card, Col, Container, ListGroup, Row } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';
import LoadingOverlay from '../components/LoadingOverlay';
import { fetchApplications } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import type { LoanApplication } from '../types';

function formatMoney(value: number) {
  return new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
}

function statusLabel(status: string) {
  switch (status) {
    case 'approved':
      return 'Одобрен';
    case 'paid':
      return 'Закрыт';
    case 'pending':
      return 'В ожидании';
    case 'rejected':
      return 'Отклонён';
    default:
      return status;
  }
}

export default function PaymentHistoryPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchApplications(user.email)
      .then(setApplications)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.roles?.name !== 'client') {
    return <Navigate to="/employee" replace />;
  }

  const approvedApplications = applications.filter((app) => app.status === 'approved' || app.status === 'paid');

  const statusVariant = (status: string) => {
    if (status === 'approved' || status === 'paid') return 'success';
    if (status === 'pending') return 'warning';
    return 'danger';
  };

  return (
    <Container>
      <LoadingOverlay active={loading} />

      <Row className="mb-4">
        <Col md={8}>
          <Card className="p-4">
            <h4>История выплат</h4>
            <p className="text-muted">Проверьте прошлые, текущие и будущие платежи по вашим кредитным заявкам.</p>
            <div className="d-flex flex-wrap gap-2 mt-3">
              <Link to="/client" className="btn btn-outline-secondary">Назад в кабинет</Link>
              <Link to="/client/apply" className="btn btn-primary">Подать новую заявку</Link>
            </div>
          </Card>
        </Col>
      </Row>

      {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}

      {approvedApplications.length === 0 ? (
        <Card className="p-4">
          <p className="mb-0">Нет одобренных или закрытых кредитов. История выплат доступна только для одобренных заявок.</p>
        </Card>
      ) : (
        <Accordion defaultActiveKey={approvedApplications[0]?.id} alwaysOpen>
          {approvedApplications.map((app, index) => {
            const payments = app.loan_payments ?? [];
            const totalPaid = payments.reduce((sum, payment) => sum + payment.payment_amount, 0);
            const paidCount = payments.length;
            const monthlyPayment = app.recommended_term > 0
              ? Number((app.recommended_amount / app.recommended_term).toFixed(2))
              : 0;
            const remainingMonths = Math.max(0, app.recommended_term - paidCount);
            const remainingBalance = Math.max(0, app.amount - totalPaid);
            const futurePayments = Array.from({ length: remainingMonths }, (_, idx) => ({
              month: paidCount + idx + 1,
              amount: monthlyPayment,
            }));

            return (
              <Accordion.Item eventKey={app.id} key={app.id}>
                <Accordion.Header>
                  <div className="d-flex justify-content-between w-100 align-items-center">
                    <div>
                      {formatMoney(app.amount)} — {statusLabel(app.status)}
                    </div>
                    <Badge bg={statusVariant(app.status)}>{statusLabel(app.status)}</Badge>
                  </div>
                </Accordion.Header>
                <Accordion.Body>
                  <Row className="mb-3">
                    <Col md={6}>
                      <p className="mb-1"><strong>Цель:</strong> {app.purpose || 'Не указано'}</p>
                      <p className="mb-1"><strong>Срок:</strong> {app.recommended_term} мес</p>
                      <p className="mb-1"><strong>Рекомендованный платёж:</strong> {formatMoney(monthlyPayment)}</p>
                    </Col>
                    <Col md={6}>
                      <p className="mb-1"><strong>Выплачено всего:</strong> {formatMoney(totalPaid)}</p>
                      <p className="mb-1"><strong>Остаток:</strong> {formatMoney(remainingBalance)}</p>
                      <p className="mb-0"><strong>Закрыто:</strong> {app.status === 'paid' ? 'Да' : 'Нет'}</p>
                    </Col>
                  </Row>

                  <Card className="mb-3 border-light shadow-sm">
                    <Card.Body>
                      <h6>Прошлые платежи</h6>
                      {payments.length > 0 ? (
                        <ListGroup variant="flush">
                          {payments.map((payment, idx) => (
                            <ListGroup.Item key={idx}>
                              Платёж {idx + 1}: {formatMoney(payment.payment_amount)}
                            </ListGroup.Item>
                          ))}
                        </ListGroup>
                      ) : (
                        <p className="mb-0 text-muted">Платежи пока не совершались.</p>
                      )}
                    </Card.Body>
                  </Card>

                  <Card className="mb-3 border-light shadow-sm">
                    <Card.Body>
                      <h6>Текущий платёж</h6>
                      {app.status === 'approved' && remainingMonths > 0 ? (
                        <>
                          <p className="mb-1">Следующий платёж: <strong>{formatMoney(monthlyPayment)}</strong></p>
                          <p className="mb-0">Осталось платежей: {remainingMonths}</p>
                        </>
                      ) : app.status === 'paid' ? (
                        <p className="mb-0">Кредит полностью погашен.</p>
                      ) : (
                        <p className="mb-0 text-muted">График выплат станет доступен после одобрения кредита.</p>
                      )}
                    </Card.Body>
                  </Card>

                  <Card className="border-light shadow-sm">
                    <Card.Body>
                      <h6>Будущие платежи</h6>
                      {futurePayments.length > 0 ? (
                        <ListGroup variant="flush">
                          {futurePayments.slice(0, 6).map((item) => (
                            <ListGroup.Item key={item.month}>
                              Месяц {item.month}: {formatMoney(item.amount)}
                            </ListGroup.Item>
                          ))}
                          {futurePayments.length > 6 && (
                            <ListGroup.Item className="text-muted">
                              И ещё {futurePayments.length - 6} платежей по {formatMoney(monthlyPayment)}
                            </ListGroup.Item>
                          )}
                        </ListGroup>
                      ) : (
                        <p className="mb-0 text-muted">Нет предстоящих платежей.</p>
                      )}
                    </Card.Body>
                  </Card>
                </Accordion.Body>
              </Accordion.Item>
            );
          })}
        </Accordion>
      )}
    </Container>
  );
}
