import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';

dotenv.config();

const app = express();
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

const {
  PGHOST = 'localhost',
  PGPORT = '5432',
  PGUSER,
  PGPASSWORD,
  PGDATABASE,
  SERVER_PORT = 4000
} = process.env;

if (!PGUSER || !PGPASSWORD || !PGDATABASE) {
  console.error('PGUSER, PGPASSWORD and PGDATABASE must be set in server/.env');
  process.exit(1);
}

const pool = new Pool({
  host: PGHOST,
  port: Number(PGPORT),
  user: PGUSER,
  password: PGPASSWORD,
  database: PGDATABASE
});

pool.query('ALTER TABLE loan_applications ADD COLUMN IF NOT EXISTS reject_reason text').catch((error) => {
  console.warn('Unable to ensure reject_reason column exists:', error.message);
});

function analyzeLoan(amount, termMonths, monthlyIncome, existingDebt) {
  const debtToIncome = existingDebt / Math.max(monthlyIncome, 1);
  const utilization = amount / Math.max(monthlyIncome * termMonths, 1);
  let score = 100 - 35 * debtToIncome - 45 * utilization - 4 * (termMonths / 12);
  score += Math.min(15, monthlyIncome / 10000 * 10);
  return Math.round(Math.max(0, Math.min(100, score)) * 100) / 100;
}

function recommendLoan(amount, termMonths, monthlyIncome, score) {
  const baseTerm = Math.min(termMonths, 36);
  const safeAmount = Math.min(amount, Math.max(1000, Math.round(monthlyIncome * 6)));
  const recommendedTerm = score > 70 ? baseTerm : Math.min(24, baseTerm);
  return {
    recommendedAmount: safeAmount,
    recommendedTerm,
    monthlyPayment: Math.round((safeAmount / recommendedTerm) * 100) / 100
  };
}

function getAgeCoefficient(age) {
  if (age < 25) return -5;
  if (age < 35) return 7;
  if (age < 55) return 12;
  return -5;
}

function computeSystemScore(amount, termMonths, monthlyIncome, age, hasCreditHistory) {
  const incomeComponent = monthlyIncome / 1000 * 0.3;
  const requestedRatio = amount / Math.max(termMonths, 1);
  const amountComponent = requestedRatio / 1000 * 0.5;
  const baseScore = incomeComponent - amountComponent + getAgeCoefficient(age) + (hasCreditHistory ? 10 : 0);
  const normalized = baseScore * 2 + 30;
  return Math.round(Math.max(0, Math.min(100, normalized)) * 100) / 100;
}

function parseNumber(value) {
  if (value === null || value === undefined) return 0;
  return typeof value === 'number' ? value : Number(value);
}

function normalizeApplication(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    amount: parseNumber(row.amount),
    term_months: row.term_months,
    monthly_income: parseNumber(row.monthly_income),
    existing_debt: parseNumber(row.existing_debt),
    purpose: row.purpose,
    score: parseNumber(row.score),
    recommended_amount: parseNumber(row.recommended_amount),
    recommended_term: row.recommended_term,
    status: row.status,
    reject_reason: row.reject_reason || null,
    has_credit_history: row.has_credit_history || false,
    system_score: row.system_score !== undefined ? parseNumber(row.system_score) : undefined,
    created_at: row.created_at,
    users: {
      email: row.email,
      full_name: row.full_name,
      birth_date: row.birth_date
    },
    loan_payments: Array.isArray(row.loan_payments)
      ? row.loan_payments.map((payment) => ({ payment_amount: parseNumber(payment.payment_amount) }))
      : []
  };
}

async function findUserByEmail(email) {
  const result = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.birth_date, u.password_hash, u.role_id, r.name AS role_name
     FROM users u
     LEFT JOIN roles r ON r.id = u.role_id
     WHERE u.email = $1
     LIMIT 1`,
    [email]
  );
  if (!result.rows.length) return null;
  const row = result.rows[0];
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    birth_date: row.birth_date,
    password_hash: row.password_hash,
    role_id: row.role_id,
    roles: { name: row.role_name }
  };
}

async function getRoleByName(name) {
  const result = await pool.query('SELECT id, name FROM roles WHERE name = $1 LIMIT 1', [name]);
  return result.rows[0];
}

app.get('/api/roles', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name FROM roles ORDER BY id');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/register', async (req, res) => {
  const { email, password, fullName, birthDate } = req.body;

  // Более детальная валидация
  if (!email || typeof email !== 'string' || email.trim() === '') {
    return res.status(400).json({ error: 'Email обязателен' });
  }
  if (!password || typeof password !== 'string' || password.trim() === '') {
    return res.status(400).json({ error: 'Пароль обязателен' });
  }
  if (!fullName || typeof fullName !== 'string' || fullName.trim() === '') {
    return res.status(400).json({ error: 'ФИО обязательно' });
  }
  if (!birthDate || typeof birthDate !== 'string' || birthDate.trim() === '') {
    return res.status(400).json({ error: 'Дата рождения обязательна' });
  }

  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const role = await getRoleByName('client');
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, full_name, birth_date, role_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, full_name, birth_date, role_id',
      [email.trim(), passwordHash, fullName.trim(), birthDate, role.id]
    );
    const user = result.rows[0];
    res.json({ ...user, roles: { name: role.name } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email и пароль обязательны' });
  }

  const user = await findUserByEmail(email);
  if (!user || !user.password_hash) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }

  const passwordMatches = await bcrypt.compare(password, user.password_hash);
  if (!passwordMatches) {
    return res.status(401).json({ error: 'Неверный email или пароль' });
  }

  res.json({
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    birth_date: user.birth_date,
    role_id: user.role_id,
    roles: user.roles
  });
});

app.get('/api/applications', async (req, res) => {
  const { email } = req.query;
  try {
    const user = email ? await findUserByEmail(String(email)) : null;
    if (!user && email) return res.status(404).json({ error: 'User not found' });

    const params = [];
    let filter = '';
    if (user && user.roles?.name !== 'employee') {
      params.push(user.id);
      filter = 'WHERE la.user_id = $1';
    }

    const result = await pool.query(
      `SELECT
         la.*, u.email, u.full_name, u.birth_date,
         EXISTS(
           SELECT 1 FROM loan_applications la2
           WHERE la2.user_id = la.user_id AND la2.id <> la.id
         ) AS has_credit_history,
         COALESCE(json_agg(json_build_object('payment_amount', lp.payment_amount) ORDER BY lp.paid_at) FILTER (WHERE lp.id IS NOT NULL), '[]') AS loan_payments
       FROM loan_applications la
       JOIN users u ON u.id = la.user_id
       LEFT JOIN loan_payments lp ON lp.application_id = la.id
       ${filter}
       GROUP BY la.id, u.email, u.full_name, u.birth_date
       ORDER BY la.created_at DESC`,
      params
    );

    res.json(result.rows.map(normalizeApplication));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applications', async (req, res) => {
  const { email, amount, termMonths, monthlyIncome, existingDebt, purpose } = req.body;
  if (!email || !amount || !termMonths || monthlyIncome === undefined || !purpose) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // Вычисляем возраст из даты рождения
    const birthDate = new Date(user.birth_date);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    const historyResult = await pool.query('SELECT COUNT(*) AS total FROM loan_applications WHERE user_id = $1', [user.id]);
    const hasCreditHistory = Number(historyResult.rows[0].total) > 0;
    const systemScore = computeSystemScore(amount, termMonths, monthlyIncome, age, hasCreditHistory);
    const score = analyzeLoan(amount, termMonths, monthlyIncome, existingDebt || 0);
    const recommendation = recommendLoan(amount, termMonths, monthlyIncome, score);
    const autoStatus = amount <= monthlyIncome * 2 && systemScore >= 60 ? 'approved' : 'pending';

    const result = await pool.query(
      `INSERT INTO loan_applications
        (user_id, amount, term_months, monthly_income, existing_debt, purpose, score, recommended_amount, recommended_term, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        user.id,
        amount,
        termMonths,
        monthlyIncome,
        existingDebt || 0,
        purpose,
        score,
        recommendation.recommendedAmount,
        recommendation.recommendedTerm,
        autoStatus
      ]
    );
    const appRow = result.rows[0];
    res.json({
      ...normalizeApplication({ ...appRow, email: user.email, full_name: user.full_name, birth_date: user.birth_date, loan_payments: [] }),
      recommendation,
      system_score: systemScore,
      autoStatus
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applications/:id/decision', async (req, res) => {
  const { id } = req.params;
  const { action, email, reason } = req.body;
  if (!id || !action || !email) return res.status(400).json({ error: 'Missing id, action or email' });

  try {
    const user = await findUserByEmail(email);
    if (!user?.roles?.name || user.roles.name !== 'employee') {
      return res.status(403).json({ error: 'Only employee can approve or reject applications' });
    }

    const status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : null;
    if (!status) return res.status(400).json({ error: 'Action must be approve or reject' });

    const query = action === 'reject'
      ? 'UPDATE loan_applications SET status = $1, reject_reason = $2 WHERE id = $3 RETURNING *'
      : 'UPDATE loan_applications SET status = $1, reject_reason = NULL WHERE id = $2 RETURNING *';
    const values = action === 'reject' ? [status, reason || null, id] : [status, id];

    const result = await pool.query(query, values);
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/applications/:id/payment', async (req, res) => {
  const { id } = req.params;
  const { amount } = req.body;
  if (!id || !amount) return res.status(400).json({ error: 'Missing id or amount' });

  try {
    const applicationResult = await pool.query('SELECT * FROM loan_applications WHERE id = $1', [id]);
    if (!applicationResult.rows.length) return res.status(404).json({ error: 'Application not found' });
    const application = applicationResult.rows[0];

    const paymentResult = await pool.query(
      'INSERT INTO loan_payments (application_id, payment_amount) VALUES ($1, $2) RETURNING *',
      [id, amount]
    );

    const totalPaidResult = await pool.query('SELECT COALESCE(SUM(payment_amount), 0) AS total_paid FROM loan_payments WHERE application_id = $1', [id]);
    const totalPaid = parseNumber(totalPaidResult.rows[0].total_paid);

    if (totalPaid >= parseNumber(application.amount)) {
      await pool.query('UPDATE loan_applications SET status = $1 WHERE id = $2', ['paid', id]);
    }

    res.json({ payment: paymentResult.rows[0], totalPaid });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/statistics', async (req, res) => {
  try {
    const appsResult = await pool.query('SELECT * FROM loan_applications');
    const paymentsResult = await pool.query('SELECT * FROM loan_payments');

    const apps = appsResult.rows;
    const payments = paymentsResult.rows;

    const totalApplications = apps.length;
    const approved = apps.filter((item) => item.status === 'approved').length;
    const rejected = apps.filter((item) => item.status === 'rejected').length;
    const pending = apps.filter((item) => item.status === 'pending').length;
    const paid = apps.filter((item) => item.status === 'paid').length;
    const averageScore = totalApplications ? apps.reduce((sum, item) => sum + parseNumber(item.score), 0) / totalApplications : 0;
    const totalRequested = apps.reduce((sum, item) => sum + parseNumber(item.amount), 0);
    const totalPaid = payments.reduce((sum, item) => sum + parseNumber(item.payment_amount), 0);

    res.json({
      totalApplications,
      approved,
      rejected,
      pending,
      paid,
      averageScore: Number(averageScore.toFixed(2)),
      totalRequested,
      totalPaid
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(SERVER_PORT, () => {
  console.log(`Server started at http://localhost:${SERVER_PORT}`);
});
