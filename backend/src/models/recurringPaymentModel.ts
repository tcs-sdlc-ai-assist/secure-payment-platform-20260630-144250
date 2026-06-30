import { Pool } from 'pg';
import { logger } from '../utils/logger';

// PostgreSQL pool setup
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

export interface RecurringPayment {
  id?: string;
  userId: string;
  amount: number;
  currency: string;
  gateway: 'stripe' | 'paypal';
  recurringInterval: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  nextDate?: string;
  description?: string;
  paymentHistoryId?: string;
  status: 'active' | 'cancelled' | 'failed';
  createdAt: Date;
  failureCount?: number;
  stripeCustomerId?: string;
  paymentMethodId?: string;
  paypalSubscriptionId?: string;
}

/**
 * RecurringPaymentModel provides methods to interact with the recurring_payments table.
 */
export const RecurringPaymentModel = {
  /**
   * Create a new recurring payment record.
   */
  async create(recurring: RecurringPayment): Promise<RecurringPayment> {
    const query = `
      INSERT INTO recurring_payments
        (user_id, amount, currency, gateway, recurring_interval, start_date, next_date, description, payment_history_id, status, created_at, failure_count, stripe_customer_id, payment_method_id, paypal_subscription_id)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      RETURNING id, user_id as "userId", amount, currency, gateway, recurring_interval as "recurringInterval", start_date as "startDate", next_date as "nextDate", description, payment_history_id as "paymentHistoryId", status, created_at as "createdAt", failure_count as "failureCount", stripe_customer_id as "stripeCustomerId", payment_method_id as "paymentMethodId", paypal_subscription_id as "paypalSubscriptionId"
    `;
    const values = [
      recurring.userId,
      recurring.amount,
      recurring.currency,
      recurring.gateway,
      recurring.recurringInterval,
      recurring.startDate,
      recurring.nextDate || recurring.startDate,
      recurring.description || null,
      recurring.paymentHistoryId || null,
      recurring.status,
      recurring.createdAt,
      recurring.failureCount || 0,
      recurring.stripeCustomerId || null,
      recurring.paymentMethodId || null,
      recurring.paypalSubscriptionId || null,
    ];
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (err) {
      logger.error('Error inserting recurring payment:', err);
      throw err;
    }
  },

  /**
   * Find a recurring payment by ID.
   */
  async findById(id: string): Promise<RecurringPayment | null> {
    const query = `
      SELECT
        id, user_id as "userId", amount, currency, gateway, recurring_interval as "recurringInterval",
        start_date as "startDate", next_date as "nextDate", description, payment_history_id as "paymentHistoryId",
        status, created_at as "createdAt", failure_count as "failureCount", stripe_customer_id as "stripeCustomerId",
        payment_method_id as "paymentMethodId", paypal_subscription_id as "paypalSubscriptionId"
      FROM recurring_payments
      WHERE id = $1
      LIMIT 1
    `;
    try {
      const result = await pool.query(query, [id]);
      return result.rows[0] || null;
    } catch (err) {
      logger.error('Error fetching recurring payment by ID:', err);
      throw err;
    }
  },

  /**
   * Update the status of a recurring payment.
   */
  async updateStatus(id: string, status: 'active' | 'cancelled' | 'failed'): Promise<void> {
    const query = `
      UPDATE recurring_payments
      SET status = $2
      WHERE id = $1
    `;
    try {
      await pool.query(query, [id, status]);
    } catch (err) {
      logger.error('Error updating recurring payment status:', err);
      throw err;
    }
  },

  /**
   * Update the next scheduled date for a recurring payment.
   */
  async updateNextDate(id: string): Promise<void> {
    // Fetch current recurring payment to determine interval
    const recurring = await RecurringPaymentModel.findById(id);
    if (!recurring) {
      throw new Error('Recurring payment not found.');
    }

    let nextDate = new Date(recurring.nextDate || recurring.startDate);
    switch (recurring.recurringInterval) {
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
      case 'yearly':
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;
    }

    const query = `
      UPDATE recurring_payments
      SET next_date = $2
      WHERE id = $1
    `;
    try {
      await pool.query(query, [id, nextDate.toISOString().split('T')[0]]);
    } catch (err) {
      logger.error('Error updating next date for recurring payment:', err);
      throw err;
    }
  },

  /**
   * Increment failure count for a recurring payment and set status to failed if threshold is reached.
   */
  async incrementFailureCount(id: string, threshold: number = 3): Promise<void> {
    const recurring = await RecurringPaymentModel.findById(id);
    if (!recurring) return;
    const newFailureCount = (recurring.failureCount || 0) + 1;
    let status = recurring.status;
    if (newFailureCount >= threshold) {
      status = 'failed';
    }
    const query = `
      UPDATE recurring_payments
      SET failure_count = $2, status = $3
      WHERE id = $1
    `;
    try {
      await pool.query(query, [id, newFailureCount, status]);
    } catch (err) {
      logger.error('Error incrementing failure count for recurring payment:', err);
      throw err;
    }
  },

  /**
   * Find all due recurring payments (nextDate <= today and status is active).
   */
  async findAllDue(): Promise<RecurringPayment[]> {
    const query = `
      SELECT
        id, user_id as "userId", amount, currency, gateway, recurring_interval as "recurringInterval",
        start_date as "startDate", next_date as "nextDate", description, payment_history_id as "paymentHistoryId",
        status, created_at as "createdAt", failure_count as "failureCount", stripe_customer_id as "stripeCustomerId",
        payment_method_id as "paymentMethodId", paypal_subscription_id as "paypalSubscriptionId"
      FROM recurring_payments
      WHERE status = 'active' AND next_date <= CURRENT_DATE
    `;
    try {
      const result = await pool.query(query);
      return result.rows;
    } catch (err) {
      logger.error('Error fetching due recurring payments:', err);
      throw err;
    }
  },
};