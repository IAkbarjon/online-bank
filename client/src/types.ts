export type Role = {
  id: number;
  name: string;
};

export type User = {
  id: string;
  email: string;
  full_name: string;
  birth_date: string;
  role_id: number;
  roles: { name: string };
};

export type LoanApplication = {
  id: string;
  amount: number;
  term_months: number;
  monthly_income: number;
  existing_debt: number;
  purpose: string;
  score: number;
  recommended_amount: number;
  recommended_term: number;
  status: string;
  reject_reason?: string | null;
  has_credit_history?: boolean;
  system_score?: number;
  created_at: string;
  users?: {
    email: string;
    full_name: string;
    birth_date?: string;
  };
  loan_payments?: Array<{ payment_amount: number }>;
};

export type Statistics = {
  totalApplications: number;
  approved: number;
  rejected: number;
  pending: number;
  paid: number;
  averageScore: number;
  totalRequested: number;
  totalPaid: number;
};
