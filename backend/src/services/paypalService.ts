import paypal from '@paypal/checkout-server-sdk';
import { logger } from '../utils/logger';

// PayPal environment setup
const environment =
  process.env.PAYPAL_MODE === 'live'
    ? new paypal.core.LiveEnvironment(
        process.env.PAYPAL_CLIENT_ID as string,
        process.env.PAYPAL_CLIENT_SECRET as string
      )
    : new paypal.core.SandboxEnvironment(
        process.env.PAYPAL_CLIENT_ID as string,
        process.env.PAYPAL_CLIENT_SECRET as string
      );

const client = new paypal.core.PayPalHttpClient(environment);

export const paypalService = {
  /**
   * Process a one-time or initial recurring payment using PayPal.
   * @param params
   */
  async processPayment(params: {
    userId: string;
    amount: number;
    currency: string;
    paypalOrderId: string;
    isRecurring?: boolean;
    recurringInterval?: 'daily' | 'weekly' | 'monthly' | 'yearly';
    recurringStartDate?: string;
    description?: string;
  }): Promise<{
    success: boolean;
    transactionId?: string;
    errorMessage?: string;
  }> {
    try {
      // Capture the PayPal order
      const request = new paypal.orders.OrdersCaptureRequest(params.paypalOrderId);
      request.requestBody({});

      const capture = await client.execute(request);

      if (
        capture.statusCode === 201 &&
        capture.result.status === 'COMPLETED'
      ) {
        return {
          success: true,
          transactionId: capture.result.id,
        };
      } else {
        return {
          success: false,
          transactionId: capture.result.id,
          errorMessage: `PayPal payment not completed: ${capture.result.status}`,
        };
      }
    } catch (err: any) {
      logger.error('PayPal payment error:', err);
      return {
        success: false,
        errorMessage: err.message || 'PayPal payment failed.',
      };
    }
  },

  /**
   * Process a recurring payment (called by recurringPaymentService).
   * Uses PayPal Billing Agreements or Subscriptions.
   */
  async processRecurringPayment(recurring: {
    userId: string;
    amount: number;
    currency: string;
    paypalSubscriptionId?: string;
    description?: string;
  }): Promise<{
    success: boolean;
    transactionId?: string;
    errorMessage?: string;
  }> {
    try {
      if (!recurring.paypalSubscriptionId) {
        return {
          success: false,
          errorMessage: 'No PayPal subscription ID for recurring payment.',
        };
      }

      // Get subscription details
      const request = new paypal.subscriptions.SubscriptionsGetRequest(
        recurring.paypalSubscriptionId
      );
      const subscription = await client.execute(request);

      if (
        subscription.statusCode === 200 &&
        subscription.result.status === 'ACTIVE'
      ) {
        // Payment will be processed automatically by PayPal for active subscriptions
        return {
          success: true,
          transactionId: subscription.result.id,
        };
      } else {
        return {
          success: false,
          transactionId: subscription.result.id,
          errorMessage: `PayPal subscription not active: ${subscription.result.status}`,
        };
      }
    } catch (err: any) {
      logger.error('PayPal recurring payment error:', err);
      return {
        success: false,
        errorMessage: err.message || 'PayPal recurring payment failed.',
      };
    }
  },
};