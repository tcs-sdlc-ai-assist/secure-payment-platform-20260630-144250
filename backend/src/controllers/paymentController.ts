import { Request, Response, NextFunction } from 'express';
import { stripeService } from '../services/stripeService';
import { paypalService } from '../services/paypalService';
import { recurringPaymentService } from '../services/recurringPaymentService';
import { notificationService } from '../services/notificationService';
import { PaymentHistoryModel } from '../models/paymentHistoryModel';
import { RecurringPaymentModel } from '../models/recurringPaymentModel';
import { logger } from '../utils/logger';

/**
 * Initiate a one-time or recurring payment.
 * Handles both Stripe and PayPal, and schedules recurring payments if requested.
 */
export const initiatePayment = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const {
      amount,
      currency,
      paymentGateway,
      paymentMethodId,
      isRecurring,
      recurringInterval,
      recurringStartDate,
      description,
      paypalOrderId,
    } = req.body;

    if (!amount || !currency || !paymentGateway) {
      res.status(400).json({ error: 'Missing required payment parameters.' });
      return;
    }

    let paymentResult;
    let paymentHistoryId: string | undefined;

    if (paymentGateway === 'stripe') {
      // Stripe payment flow
      paymentResult = await stripeService.processPayment({
        userId,
        amount,
        currency,
        paymentMethodId,
        isRecurring,
        recurringInterval,
        recurringStartDate,
        description,
      });
    } else if (paymentGateway === 'paypal') {
      // PayPal payment flow
      paymentResult = await paypalService.processPayment({
        userId,
        amount,
        currency,
        paypalOrderId,
        isRecurring,
        recurringInterval,
        recurringStartDate,
        description,
      });
    } else {
      res.status(400).json({ error: 'Unsupported payment gateway.' });
      return;
    }

    // If payment is successful, record in payment history
    if (paymentResult.success) {
      // Save payment history (no card data stored)
      const paymentHistory = await PaymentHistoryModel.create({
        userId,
        amount,
        currency,
        gateway: paymentGateway,
        status: 'success',
        transactionId: paymentResult.transactionId,
        description,
        isRecurring: !!isRecurring,
        createdAt: new Date(),
      });
      paymentHistoryId = paymentHistory.id;

      // If recurring, schedule the recurring payment
      if (isRecurring && recurringInterval && recurringStartDate) {
        await recurringPaymentService.scheduleRecurringPayment({
          userId,
          amount,
          currency,
          gateway: paymentGateway,
          recurringInterval,
          startDate: recurringStartDate,
          description,
          paymentHistoryId,
        });
      }

      // Send notification
      await notificationService.sendPaymentSuccessNotification(userId, {
        amount,
        currency,
        gateway: paymentGateway,
        description,
        isRecurring,
      });

      res.status(200).json({
        message: isRecurring
          ? 'Recurring payment scheduled and initial payment successful.'
          : 'Payment successful.',
        transactionId: paymentResult.transactionId,
        paymentHistoryId,
      });
    } else {
      // Save failed payment attempt
      await PaymentHistoryModel.create({
        userId,
        amount,
        currency,
        gateway: paymentGateway,
        status: 'failed',
        transactionId: paymentResult.transactionId || null,
        description,
        isRecurring: !!isRecurring,
        createdAt: new Date(),
        errorMessage: paymentResult.errorMessage,
      });

      // Send failure notification
      await notificationService.sendPaymentFailureNotification(userId, {
        amount,
        currency,
        gateway: paymentGateway,
        description,
        isRecurring,
        error: paymentResult.errorMessage,
      });

      res.status(402).json({
        error: paymentResult.errorMessage || 'Payment failed.',
      });
    }
  } catch (err) {
    logger.error('Error in initiatePayment:', err);
    next(err);
  }
};

/**
 * Get payment history for the authenticated user.
 */
export const getPaymentHistory = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const history = await PaymentHistoryModel.findAllByUserId(userId);
    res.status(200).json({ history });
  } catch (err) {
    logger.error('Error in getPaymentHistory:', err);
    next(err);
  }
};

/**
 * Cancel a recurring payment.
 */
export const cancelRecurringPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { recurringPaymentId } = req.params;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const recurringPayment = await RecurringPaymentModel.findById(recurringPaymentId);

    if (!recurringPayment || recurringPayment.userId !== userId) {
      res.status(404).json({ error: 'Recurring payment not found.' });
      return;
    }

    await recurringPaymentService.cancelRecurringPayment(recurringPaymentId);

    // Send notification
    await notificationService.sendRecurringPaymentCancelledNotification(userId, {
      recurringPaymentId,
      amount: recurringPayment.amount,
      currency: recurringPayment.currency,
      gateway: recurringPayment.gateway,
      description: recurringPayment.description,
    });

    res.status(200).json({ message: 'Recurring payment cancelled.' });
  } catch (err) {
    logger.error('Error in cancelRecurringPayment:', err);
    next(err);
  }
};