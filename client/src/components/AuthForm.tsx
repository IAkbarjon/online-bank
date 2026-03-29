import { useState } from 'react';
import { Button, Form, Card } from 'react-bootstrap';

type AuthMode = 'login' | 'register';

type Props = {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onSubmit: (data: { email: string; password: string; fullName?: string }) => void;
  loading: boolean;
  error?: string | null;
};

export default function AuthForm({ mode, onModeChange, onSubmit, loading, error }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === 'register' && password !== confirmPassword) return;
    onSubmit({ email, password, fullName: mode === 'register' ? fullName : undefined });
  };

  return (
    <Card className="p-4">
      <h3 className="mb-4 text-center">{mode === 'login' ? 'Вход в аккаунт' : 'Регистрация'}</h3>
      <Form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <Form.Group className="mb-3">
            <Form.Label>ФИО</Form.Label>
            <Form.Control value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Иван Иванов" />
          </Form.Group>
        )}

        <Form.Group className="mb-3">
          <Form.Label>Email</Form.Label>
          <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ivan@example.com" required />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Пароль</Form.Label>
          <Form.Control type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
        </Form.Group>

        {mode === 'register' && (
          <Form.Group className="mb-3">
            <Form.Label>Повторите пароль</Form.Label>
            <Form.Control type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
          </Form.Group>
        )}

        {error && <div className="text-danger mb-3">{error}</div>}

        <Button type="submit" variant="primary" className="w-100" disabled={loading}>
          {mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
        </Button>
      </Form>
      <div className="text-center text-muted small mt-3">
        {mode === 'login' ? 'Нет аккаунта? ' : 'Уже есть аккаунт? '}
        <Button variant="link" size="sm" className="p-0" onClick={() => onModeChange(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Регистрация' : 'Вход'}
        </Button>
      </div>
    </Card>
  );
}
