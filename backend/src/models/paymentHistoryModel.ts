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

export interface PaymentHistory {
  id?: string;
  userId: string;
  amount: number;
  currency: string;
  gateway: string;
  status: 'success' | 'failed';
  transactionId: string | null;
  description?: string;
  isRecurring: boolean;
  createdAt: Date;
  errorMessage?: string | null;
}

/**
 * PaymentHistoryModel provides methods to interact with the payment_history table.
 */
export const PaymentHistoryModel = {
  /**
   * Create a new payment history record.
   */
  async create(payment: PaymentHistory): Promise<PaymentHistory> {
    const query = `
      INSERT INTO payment_history
        (user_id, amount, currency, gateway, status, transaction_id, description, is_recurring, created_at, error_message)
      VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, user_id as "userId", amount, currency, gateway, status, transaction_id as "transactionId", description, is_recurring as "isRecurring", created_at as "createdAt", error_message as "errorMessage"
    `;
    const values = [
      payment.userId,
      payment.amount,
      payment.currency,
      payment.gateway,
      payment.status,
      payment.transactionId,
      payment.description || null,
      payment.isRecurring,
      payment.createdAt,
      payment.errorMessage || null,
    ];
    try {
      const result = await pool.query(query, values);
      return result.rows[0];
    } catch (err) {
      logger.error('Error inserting payment history:', err);
      throw err;
    }
  },

  /**
   * Find all payment history records for a user.
   */
  async findAllByUserId(userId: string): Promise<PaymentHistory[]> {
    const query = `
      SELECT
        id, user_id as "userId", amount, currency, gateway, status, transaction_id as "transactionId",
        description, is_recurring as "isRecurring", created_at as "createdAt", error_message as "errorMessage"
      FROM payment_history
      WHERE user_id = $1
      ORDER BY created_at DESC
    `;
    try {
      const result = await pool.query(query, [userId]);
      return result.rows;
    } catch (err) {
      logger.error('Error fetching payment history:', err);
      throw err;
    }
  },
};