import { useState } from 'react';
import { Container, Alert, Card } from 'react-bootstrap';
import { Link, Navigate } from 'react-router-dom';
import LoanForm from '../components/LoanForm';
import LoadingOverlay from '../components/LoadingOverlay';
import { submitApplication } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

export default function ClientApplyPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user) return <Navigate to="/auth" replace />;
  if (user.roles?.name !== 'client') return <Navigate to="/employee" replace />;

  const handleSubmit = async (payload: {
    amount: number;
    termMonths: number;
    monthlyIncome: number;
    existingDebt: number;
    purpose: string;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const result = await submitApplication({ ...payload, email: user.email });
      setSuccess(`Заявка отправлена. Рекомендация: ${result.recommendation.recommendedAmount} ₽ на ${result.recommendation.recommendedTerm} мес, платёж ${result.recommendation.monthlyPayment} ₽.`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container>
      <LoadingOverlay active={loading} />
      <Card className="p-4 mb-4">
        <h4>Подать новую заявку</h4>
        <p>Заполните параметры кредита, чтобы увидеть аннуитетный и дифференцированный график платежей.</p>
        <Link to="/client" className="btn btn-outline-secondary">Вернуться в кабинет</Link>
      </Card>

      {error && <Alert variant="danger" onClose={() => setError(null)} dismissible>{error}</Alert>}
      {success && <Alert variant="success" onClose={() => setSuccess(null)} dismissible>{success}</Alert>}

      <LoanForm onSubmit={handleSubmit} loading={loading} userBirthDate={user.birth_date} />
    </Container>
  );
}
