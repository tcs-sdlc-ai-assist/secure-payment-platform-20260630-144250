import Stripe from 'stripe';
import { logger } from '../utils/logger';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: '2023-10-16',
});

/**
 * Processes a one-time or initial recurring payment using Stripe.
 * Card data is never stored on the platform (PCI DSS compliance).
 */
export const stripeService = {
  /**
   * Process a one-time or initial recurring payment.
   */
  async processPayment(params: {
    userId: string;
    amount: number;
    currency: string;
    paymentMethodId: string;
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
      // Amount in smallest currency unit (e.g., cents)
      const amountInMinor = Math.round(params.amount * 100);

      // Create a PaymentIntent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInMinor,
        currency: params.currency,
        payment_method: params.paymentMethodId,
        confirmation_method: 'automatic',
        confirm: true,
        description: params.description,
        metadata: {
          userId: params.userId,
          isRecurring: params.isRecurring ? 'true' : 'false',
        },
      });

      if (paymentIntent.status === 'succeeded') {
        return {
          success: true,
          transactionId: paymentIntent.id,
        };
      } else {
        return {
          success: false,
          transactionId: paymentIntent.id,
          errorMessage: `Payment not successful: ${paymentIntent.status}`,
        };
      }
    } catch (err: any) {
      logger.error('Stripe payment error:', err);
      return {
        success: false,
        errorMessage: err.message || 'Stripe payment failed.',
      };
    }
  },

  /**
   * Process a recurring payment (called by recurringPaymentService).
   * Uses a saved payment method or customer reference.
   */
  async processRecurringPayment(recurring: {
    userId: string;
    amount: number;
    currency: string;
    paymentMethodId?: string;
    stripeCustomerId?: string;
    description?: string;
  }): Promise<{
    success: boolean;
    transactionId?: string;
    errorMessage?: string;
  }> {
    try {
      // Retrieve customer and default payment method
      if (!recurring.stripeCustomerId) {
        return {
          success: false,
          errorMessage: 'No Stripe customer ID for recurring payment.',
        };
      }

      const amountInMinor = Math.round(recurring.amount * 100);

      // Create a PaymentIntent for the recurring payment
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInMinor,
        currency: recurring.currency,
        customer: recurring.stripeCustomerId,
        payment_method: recurring.paymentMethodId,
        off_session: true,
        confirm: true,
        description: recurring.description,
        metadata: {
          userId: recurring.userId,
          isRecurring: 'true',
        },
      });

      if (paymentIntent.status === 'succeeded') {
        return {
          success: true,
          transactionId: paymentIntent.id,
        };
      } else {
        return {
          success: false,
          transactionId: paymentIntent.id,
          errorMessage: `Recurring payment not successful: ${paymentIntent.status}`,
        };
      }
    } catch (err: any) {
      logger.error('Stripe recurring payment error:', err);
      return {
        success: false,
        errorMessage: err.message || 'Stripe recurring payment failed.',
      };
    }
  },
};