import { RecurringPaymentModel } from '../models/recurringPaymentModel';
import { PaymentHistoryModel } from '../models/paymentHistoryModel';
import { stripeService } from './stripeService';
import { paypalService } from './paypalService';
import { notificationService } from './notificationService';
import { logger } from '../utils/logger';

export interface ScheduleRecurringPaymentParams {
  userId: string;
  amount: number;
  currency: string;
  gateway: 'stripe' | 'paypal';
  recurringInterval: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  description?: string;
  paymentHistoryId?: string;
}

/**
 * Schedules a recurring payment for a user.
 * Stores the recurring payment details in the database.
 */
export const scheduleRecurringPayment = async (
  params: ScheduleRecurringPaymentParams
): Promise<void> => {
  try {
    await RecurringPaymentModel.create({
      userId: params.userId,
      amount: params.amount,
      currency: params.currency,
      gateway: params.gateway,
      recurringInterval: params.recurringInterval,
      startDate: params.startDate,
      description: params.description,
      paymentHistoryId: params.paymentHistoryId,
      status: 'active',
      createdAt: new Date(),
    });
    logger.info(
      `Recurring payment scheduled for user ${params.userId} (${params.gateway})`
    );
  } catch (err) {
    logger.error('Error scheduling recurring payment:', err);
    throw err;
  }
};

/**
 * Cancels a recurring payment by ID.
 */
export const cancelRecurringPayment = async (
  recurringPaymentId: string
): Promise<void> => {
  try {
    await RecurringPaymentModel.updateStatus(recurringPaymentId, 'cancelled');
    logger.info(`Recurring payment ${recurringPaymentId} cancelled`);
  } catch (err) {
    logger.error('Error cancelling recurring payment:', err);
    throw err;
  }
};

/**
 * Processes all due recurring payments.
 * This function should be called by a scheduled job (e.g., cron).
 */
export const processDueRecurringPayments = async (): Promise<void> => {
  try {
    const duePayments = await RecurringPaymentModel.findAllDue();
    for (const recurring of duePayments) {
      try {
        let paymentResult;
        if (recurring.gateway === 'stripe') {
          paymentResult = await stripeService.processRecurringPayment(recurring);
        } else if (recurring.gateway === 'paypal') {
          paymentResult = await paypalService.processRecurringPayment(recurring);
        } else {
          logger.warn(
            `Unsupported gateway for recurring payment ${recurring.id}: ${recurring.gateway}`
          );
          continue;
        }

        if (paymentResult.success) {
          // Record successful payment
          await PaymentHistoryModel.create({
            userId: recurring.userId,
            amount: recurring.amount,
            currency: recurring.currency,
            gateway: recurring.gateway,
            status: 'success',
            transactionId: paymentResult.transactionId,
            description: recurring.description,
            isRecurring: true,
            createdAt: new Date(),
          });

          // Update next scheduled date
          await RecurringPaymentModel.updateNextDate(recurring.id);

          // Notify user
          await notificationService.sendPaymentSuccessNotification(recurring.userId, {
            amount: recurring.amount,
            currency: recurring.currency,
            gateway: recurring.gateway,
            description: recurring.description,
            isRecurring: true,
          });
        } else {
          // Record failed payment
          await PaymentHistoryModel.create({
            userId: recurring.userId,
            amount: recurring.amount,
            currency: recurring.currency,
            gateway: recurring.gateway,
            status: 'failed',
            transactionId: paymentResult.transactionId || null,
            description: recurring.description,
            isRecurring: true,
            createdAt: new Date(),
            errorMessage: paymentResult.errorMessage,
          });

          // Notify user of failure
          await notificationService.sendPaymentFailureNotification(recurring.userId, {
            amount: recurring.amount,
            currency: recurring.currency,
            gateway: recurring.gateway,
            description: recurring.description,
            isRecurring: true,
            error: paymentResult.errorMessage,
          });

          // Optionally, deactivate after repeated failures
          await RecurringPaymentModel.incrementFailureCount(recurring.id);
        }
      } catch (err) {
        logger.error(
          `Error processing recurring payment ${recurring.id}:`,
          err
        );
      }
    }
  } catch (err) {
    logger.error('Error processing due recurring payments:', err);
    throw err;
  }
};