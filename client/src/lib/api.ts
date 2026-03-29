import type { LoanApplication, Statistics, User } from '../types';

const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

async function fetchJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...options
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Серверная ошибка');
  }
  return data as T;
}

export type LoginPayload = { email: string; password: string };
export type RegisterPayload = { email: string; password: string; fullName: string; birthDate: string };
export type ApplicationPayload = {
  email: string;
  amount: number;
  termMonths: number;
  monthlyIncome: number;
  existingDebt: number;
  purpose: string;
};

export async function login(payload: LoginPayload): Promise<User> {
  return fetchJson<User>('/login', { method: 'POST', body: JSON.stringify(payload) });
}

export async function register(payload: RegisterPayload): Promise<User> {
  return fetchJson<User>('/register', { method: 'POST', body: JSON.stringify(payload) });
}

export async function fetchApplications(email: string): Promise<LoanApplication[]> {
  return fetchJson<LoanApplication[]>(`/applications?email=${encodeURIComponent(email)}`);
}

export async function submitApplication(payload: ApplicationPayload): Promise<{ recommendation: { recommendedAmount: number; recommendedTerm: number; monthlyPayment: number } }> {
  return fetchJson<{ recommendation: { recommendedAmount: number; recommendedTerm: number; monthlyPayment: number } }>('/applications', { method: 'POST', body: JSON.stringify(payload) });
}

export async function approveApplication(id: string, email: string): Promise<void> {
  await fetchJson('/applications/' + id + '/decision', { method: 'POST', body: JSON.stringify({ action: 'approve', email }) });
}

export async function rejectApplication(id: string, email: string, reason: string): Promise<void> {
  await fetchJson('/applications/' + id + '/decision', { method: 'POST', body: JSON.stringify({ action: 'reject', email, reason }) });
}

export async function makePayment(id: string, amount: number): Promise<{ totalPaid: number }> {
  return fetchJson<{ totalPaid: number }>(`/applications/${id}/payment`, { method: 'POST', body: JSON.stringify({ amount }) });
}

export async function fetchStatistics(): Promise<Statistics> {
  return fetchJson<Statistics>('/statistics');
}
