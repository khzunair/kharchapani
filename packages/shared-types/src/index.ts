export type UserRole = 'ADMIN' | 'MEMBER';
export type PlanType = 'FREE' | 'FAMILY';
export type SubscriptionStatus = 'ACTIVE' | 'INACTIVE' | 'CANCELLED' | 'PAST_DUE';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  familyId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Family {
  id: string;
  name: string;
  createdAt: Date;
}

export interface Expense {
  id: string;
  amount: number;
  description: string;
  vendor?: string;
  categoryId?: string;
  userId: string;
  familyId: string;
  receiptUrl?: string;
  date: Date;
  isRecurring: boolean;
  aiCategorized: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  nameUrdu: string;
  icon: string;
  color: string;
  familyId?: string;
}

export interface Bill {
  id: string;
  name: string;
  amountEstimate?: number;
  dueDay: number;
  reminderDays: number;
  isActive: boolean;
  familyId: string;
  lastPaidDate?: Date;
}

export interface BudgetGoal {
  id: string;
  monthlyLimit: number;
  month: number;
  year: number;
  categoryId: string;
  familyId: string;
}

export interface Subscription {
  id: string;
  stripeCustomerId?: string;
  stripePriceId?: string;
  status: SubscriptionStatus;
  planType: PlanType;
  familyId: string;
}

export interface AiInsight {
  id: string;
  familyId: string;
  month: number;
  year: number;
  insights: Record<string, unknown>;
  createdAt: Date;
}
