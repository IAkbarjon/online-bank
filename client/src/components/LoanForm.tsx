import { FormEvent, useMemo, useState } from 'react';
import { Button, Card, Col, Form, Row, Table } from 'react-bootstrap';

type Props = {
  userBirthDate?: string;
  onSubmit: (payload: {
    amount: number;
    termMonths: number;
    monthlyIncome: number;
    existingDebt: number;
    purpose: string;
  }) => Promise<void>;
  loading: boolean;
};

function formatAmount(value: number) {
  return !value ?  '0 ₽' : `${value.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₽`;
}

function calculateAnnuity(amount: number, termMonths: number, annualRate = 0.12) {
  const monthlyRate = annualRate / 12;
  const factor = Math.pow(1 + monthlyRate, termMonths);
  const payment = amount * monthlyRate * factor / (factor - 1);
  return {
    payment: Number(payment.toFixed(2)),
    total: Number((payment * termMonths).toFixed(2))
  };
}

function calculateDifferentiated(amount: number, termMonths: number, annualRate = 0.12) {
  const monthlyRate = annualRate / 12;
  const principalPart = amount / termMonths;
  const payments = Array.from({ length: termMonths }, (_, index) => {
    const remaining = amount - principalPart * index;
    return Number((principalPart + remaining * monthlyRate).toFixed(2));
  });

  const firstPayment = payments[0];
  const lastPayment = payments[payments.length - 1];
  const averagePayment = Number((payments.reduce((sum, value) => sum + value, 0) / termMonths).toFixed(2));
  const total = Number(payments.reduce((sum, value) => sum + value, 0).toFixed(2));
  return { firstPayment, lastPayment, averagePayment, total };
}

function buildAnnuitySchedule(amount: number, termMonths: number, annualRate = 0.12) {
  const monthlyRate = annualRate / 12;
  const payment = calculateAnnuity(amount, termMonths, annualRate).payment;
  let balance = amount;

  return Array.from({ length: Math.min(termMonths, 12) }, (_, index) => {
    const interest = Number((balance * monthlyRate).toFixed(2));
    const principal = Number((payment - interest).toFixed(2));
    balance = Number((balance - principal).toFixed(2));
    return {
      month: index + 1,
      payment,
      principal,
      interest,
      balance: Math.max(0, balance)
    };
  });
}

export default function LoanForm({ onSubmit, loading, userBirthDate }: Props) {
  const [amount, setAmount] = useState(150000);
  const [termMonths, setTermMonths] = useState(24);
  const [monthlyIncome, setMonthlyIncome] = useState(50000);
  const [existingDebt, setExistingDebt] = useState(0);
  const [purpose, setPurpose] = useState('Покупка автомобиля');

  // Вычисляем возраст из даты рождения
  const calculateAge = (birthDateStr: string) => {
    const birthDate = new Date(birthDateStr);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const userAge = userBirthDate ? calculateAge(userBirthDate) : null;

  const annualRate = 0.12;
  const annuity = useMemo(() => calculateAnnuity(amount, termMonths, annualRate), [amount, termMonths]);
  const differentiated = useMemo(() => calculateDifferentiated(amount, termMonths, annualRate), [amount, termMonths]);
  const annuitySchedule = useMemo(() => buildAnnuitySchedule(amount, termMonths, annualRate), [amount, termMonths]);
  const insurance = useMemo(() => amount * 0.01, [amount]);
  const commission = useMemo(() => amount * 0.005, [amount]);
  const fullCost = useMemo(() => annuity.total + insurance + commission, [annuity.total, insurance, commission]);
  const effectiveAnnualRate = useMemo(() => {
    const effectiveMonthly = Math.pow(fullCost / amount, 1 / termMonths) - 1;
    return Number((effectiveMonthly * 12 * 100).toFixed(2));
  }, [fullCost, amount, termMonths]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit({ amount, termMonths, monthlyIncome, existingDebt, purpose });
  };

  return (
    <Card className="p-4 mb-4">
      <h5>Новая заявка на кредит</h5>
      <Form onSubmit={handleSubmit}>
        <Row className="g-3 mb-3">
          <Col md={4}>
            <Form.Group>
              <Form.Label>Сумма кредита</Form.Label>
              <Form.Control type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} min={1000} />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Срок (месяцев)</Form.Label>
              <Form.Control type="number" value={termMonths} onChange={(e) => setTermMonths(Number(e.target.value))} min={6} />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Возраст</Form.Label>
              <Form.Control type="text" value={userAge ? `${userAge} лет` : 'Не указан'} disabled />
            </Form.Group>
          </Col>
        </Row>

        <Row className="g-3 mb-3">
          <Col md={4}>
            <Form.Group>
              <Form.Label>Цель кредита</Form.Label>
              <Form.Control value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Ежемесячный доход</Form.Label>
              <Form.Control type="number" value={monthlyIncome} onChange={(e) => setMonthlyIncome(Number(e.target.value))} min={0} />
            </Form.Group>
          </Col>
          <Col md={4}>
            <Form.Group>
              <Form.Label>Существующая задолженность</Form.Label>
              <Form.Control type="number" value={existingDebt} onChange={(e) => setExistingDebt(Number(e.target.value))} min={0} />
            </Form.Group>
          </Col>
        </Row>

        <div className="mb-4">
          <h6>Аннуитетный платёж</h6>
          <p>Платёж: <strong>{formatAmount(annuity.payment)}</strong></p>
          <p>Общая сумма выплат: <strong>{formatAmount(annuity.total)}</strong></p>
        </div>

        <div className="mb-4">
          <h6>Дифференцированный платёж</h6>
          <p>Первый платёж: <strong>{formatAmount(differentiated.firstPayment)}</strong></p>
          <p>Последний платёж: <strong>{formatAmount(differentiated.lastPayment)}</strong></p>
          <p>Средний платёж: <strong>{formatAmount(differentiated.averagePayment)}</strong></p>
          <p>Общая сумма выплат: <strong>{formatAmount(differentiated.total)}</strong></p>
        </div>

        <div className="mb-4">
          <h6>Эффективная ставка и ПСК</h6>
          <p>Страховка: <strong>{formatAmount(insurance)}</strong></p>
          <p>Комиссия: <strong>{formatAmount(commission)}</strong></p>
          <p>Общая стоимость кредита: <strong>{formatAmount(fullCost)}</strong></p>
          <p>Эффективная годовая ставка: <strong>{effectiveAnnualRate}%</strong></p>
        </div>

        <div className="mb-4">
          <h6>График платежей (первые 12 месяцев, аннуитет)</h6>
          <Table size="sm" responsive bordered>
            <thead>
              <tr>
                <th>Месяц</th>
                <th>Платёж</th>
                <th>Тело кредита</th>
                <th>Проценты</th>
                <th>Остаток</th>
              </tr>
            </thead>
            <tbody>
              {annuitySchedule.map((row) => (
                <tr key={row.month}>
                  <td>{row.month}</td>
                  <td>{formatAmount(row.payment)}</td>
                  <td>{formatAmount(row.principal)}</td>
                  <td>{formatAmount(row.interest)}</td>
                  <td>{formatAmount(row.balance)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>

        <Button type="submit" variant="primary" disabled={loading} className="w-100">Отправить заявку</Button>
      </Form>
    </Card>
  );
}
