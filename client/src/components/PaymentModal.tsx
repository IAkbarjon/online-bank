import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, ListGroup, Modal } from 'react-bootstrap';
import type { LoanApplication } from '../types';

type Props = {
  show: boolean;
  application: LoanApplication | null;
  loading?: boolean;
  onHide: () => void;
  onSubmit: (amount: number) => Promise<void>;
};

function formatMoney(value: number) {
  return new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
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

export default function PaymentModal({ show, application, loading = false, onHide, onSubmit }: Props) {
  const [paymentType, setPaymentType] = useState<'installment' | 'full'>('installment');

  useEffect(() => {
    if (!show) {
      setPaymentType('installment');
    }
  }, [show]);

  const amounts = useMemo(() => {
    if (!application) return { installment: 0, full: 0 };
    const totalPaid = application.loan_payments?.reduce((sum, payment) => sum + payment.payment_amount, 0) ?? 0;
    const installment = application.recommended_term > 0 ? Number((application.recommended_amount / application.recommended_term).toFixed(2)) : 0;
    const full = Math.max(0, application.amount - totalPaid);
    return { installment, full };
  }, [application]);

  if (!application) return null;

  const selectedAmount = paymentType === 'full' ? amounts.full : amounts.installment;
  const disabled = selectedAmount <= 0 || loading || application.status !== 'approved';

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Оплата кредита</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Card className="mb-3 p-3">
          <h5 className="mb-3">Детали заявки</h5>
          <ListGroup variant="flush">
            <ListGroup.Item><strong>Сумма кредита:</strong> {formatMoney(application.amount)}</ListGroup.Item>
            <ListGroup.Item><strong>Статус:</strong> <Badge bg={application.status === 'approved' ? 'success' : application.status === 'paid' ? 'secondary' : 'warning'}>{statusLabel(application.status)}</Badge></ListGroup.Item>
            <ListGroup.Item><strong>Сумма уже оплачено:</strong> {formatMoney(application.loan_payments?.reduce((sum, payment) => sum + payment.payment_amount, 0) ?? 0)}</ListGroup.Item>
            <ListGroup.Item><strong>Оставшийся долг:</strong> {formatMoney(amounts.full)}</ListGroup.Item>
            <ListGroup.Item><strong>Рекомендуемый платёж:</strong> {formatMoney(amounts.installment)}</ListGroup.Item>
          </ListGroup>
        </Card>

        <Card className="p-3">
          <h6>Выберите вариант оплаты</h6>
          <div className="d-flex gap-2 flex-wrap mt-2">
            <Button
              variant={paymentType === 'installment' ? 'primary' : 'outline-secondary'}
              onClick={() => setPaymentType('installment')}
              disabled={loading}
            >
              Оплатить платёж
            </Button>
            <Button
              variant={paymentType === 'full' ? 'primary' : 'outline-secondary'}
              onClick={() => setPaymentType('full')}
              disabled={loading}
            >
              Оплатить весь кредит
            </Button>
          </div>
          <div className="mt-3">
            <p className="mb-1">Сумма для оплаты:</p>
            <h4>{formatMoney(selectedAmount)}</h4>
          </div>
        </Card>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide} disabled={loading}>Отмена</Button>
        <Button variant="success" onClick={() => onSubmit(selectedAmount)} disabled={disabled}>
          {loading ? 'Обработка...' : `Оплатить ${formatMoney(selectedAmount)}`}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
