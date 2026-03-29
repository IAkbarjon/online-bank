import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Card, Form, Modal, Table } from 'react-bootstrap';
import type { LoanApplication } from '../types';

type Props = {
  application: LoanApplication | null;
  show: boolean;
  loading?: boolean;
  onHide: () => void;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string, reason: string) => Promise<void>;
};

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

function getAgeCoefficient(age: number) {
  if (age < 25) return -5;
  if (age < 35) return 7;
  if (age < 55) return 12;
  return -5;
}

function calculateSystemScore(application: LoanApplication) {
  const incomeComponent = application.monthly_income / 1000 * 0.3;
  const requestedRatio = application.amount / Math.max(application.term_months, 1);
  const amountComponent = requestedRatio / 1000 * 0.5;
  const age = calculateAge(application.users?.birth_date);
  const baseScore = incomeComponent - amountComponent + getAgeCoefficient(age) + (application.has_credit_history ? 10 : 0);
  const normalized = baseScore * 2 + 30;
  return Math.round(Math.max(0, Math.min(100, normalized)) * 100) / 100;
}

function buildRecommendation(score: number, application: LoanApplication) {
  if (application.amount <= application.monthly_income * 2 && score >= 60) {
    return 'Автоматически одобрить';
  }
  if (score >= 55) return 'Рекомендуется одобрить';
  if (score >= 40) return 'Оставить на модерацию';
  return 'Рекомендуется отказать';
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

export default function ApplicationDecisionModal({ application, show, loading, onHide, onApprove, onReject }: Props) {
  const [reason, setReason] = useState('');
  const score = useMemo(() => (application ? calculateSystemScore(application) : 0), [application]);
  const recommendation = useMemo(() => (application ? buildRecommendation(score, application) : ''), [application, score]);
  const age = useMemo(() => (application ? calculateAge(application.users?.birth_date) : 0), [application]);

  useEffect(() => {
    if (!show) {
      setReason('');
    }
  }, [show]);

  if (!application) return null;

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton>
        <Modal.Title>Заявка: {application.users?.full_name || application.users?.email}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Card className="mb-3 p-3">
          <div className="d-flex justify-content-between flex-wrap gap-3">
            <div>
              <p className="mb-1"><strong>Сумма:</strong> {application.amount.toLocaleString('ru-RU')} ₽</p>
              <p className="mb-1"><strong>Срок:</strong> {application.term_months} мес</p>
              <p className="mb-1"><strong>Возраст:</strong> {age} лет</p>
            </div>
            <div>
              <p className="mb-1"><strong>Доход:</strong> {application.monthly_income.toLocaleString('ru-RU')} ₽</p>
              <p className="mb-1"><strong>Долг:</strong> {application.existing_debt.toLocaleString('ru-RU')} ₽</p>
              <p className="mb-1"><strong>Кредитная история:</strong> {application.has_credit_history ? 'есть' : 'нет'}</p>
            </div>
            <div>
              <p className="mb-1"><strong>Статус:</strong> <Badge bg={statusVariant(application.status)}>{statusLabel(application.status)}</Badge></p>
              <p className="mb-1"><strong>Система:</strong> {recommendation}</p>
              <p className="mb-1"><strong>Скоринг:</strong> {score} / 100</p>
            </div>
          </div>
          <p className="mt-3"><strong>Цель кредита:</strong> {application.purpose}</p>
        </Card>

        <Card className="p-3 mb-3">
          <h6>Рассчёт аннуитетного платежа</h6>
          <Table size="sm" responsive>
            <tbody>
              <tr>
                <td>Рекомендуемая сумма</td>
                <td>{application.recommended_amount.toLocaleString('ru-RU')} ₽</td>
              </tr>
              <tr>
                <td>Рекомендуемый срок</td>
                <td>{application.recommended_term} мес</td>
              </tr>
            </tbody>
          </Table>
        </Card>

        {application.status === 'pending' && (
          <Form.Group className="mb-3">
            <Form.Label>Причина отказа</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Укажите причину отказа, если отклоняете заявку"
            />
          </Form.Group>
        )}
      </Modal.Body>
      <Modal.Footer>
        {application.status === 'pending' && (
          <>
            <Button variant="success" onClick={() => onApprove(application.id)} disabled={loading}>Одобрить</Button>
            <Button variant="danger" disabled={loading || !reason.trim()} onClick={() => onReject(application.id, reason.trim())}>Отклонить</Button>
          </>
        )}
        <Button variant="secondary" onClick={onHide}>Закрыть</Button>
      </Modal.Footer>
    </Modal>
  );
}
