import { Button, Table } from 'react-bootstrap';
import type { LoanApplication } from '../types';

function statusLabel(status: string) {
  switch (status) {
    case 'approved': return 'Одобрен';
    case 'paid': return 'Закрыт';
    case 'pending': return 'В ожидании';
    case 'rejected': return 'Отклонён';
    default: return status;
  }
}

type Props = {
  applications: LoanApplication[];
  role: 'client' | 'employee';
  onPay?: (application: LoanApplication) => void;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
};

export default function ApplicationsTable({ applications, role, onPay, onApprove, onReject }: Props) {
  return (
    <Table responsive striped bordered hover>
      <thead>
        <tr>
          <th>Дата</th>
          <th>Сумма</th>
          <th>Срок</th>
          <th>Баллы</th>
          <th>Статус</th>
          <th>Рекомендация</th>
          <th>Клиент</th>
          <th>Причина отказа</th>
          <th>Действия</th>
        </tr>
      </thead>
      <tbody>
        {applications.map((app) => (
          <tr key={app.id}>
            <td>{new Date(app.created_at).toLocaleDateString()}</td>
            <td>{app.amount} ₽</td>
            <td>{app.term_months} мес</td>
            <td>{app.score}</td>
            <td>{statusLabel(app.status)}</td>
            <td>{app.recommended_amount} ₽ / {app.recommended_term} мес</td>
            <td>{app.users?.full_name || app.users?.email}</td>
            <td>{app.reject_reason || '-'}</td>
            <td>
              {role === 'employee' ? (
                app.status === 'pending' ? (
                  <div className="d-flex gap-2">
                    <Button size="sm" variant="success" onClick={() => onApprove?.(app.id)}>Одобрить</Button>
                    <Button size="sm" variant="danger" onClick={() => onReject?.(app.id)}>Отклонить</Button>
                  </div>
                ) : (
                  'Нет действий'
                )
              ) : (
                app.status === 'approved' ? (
                  <Button size="sm" variant="primary" onClick={() => onPay?.(app)}>Оплатить</Button>
                ) : (
                  'Нет действий'
                )
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
