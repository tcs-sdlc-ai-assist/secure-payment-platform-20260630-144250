import { Router } from 'express';
import {
  initiatePayment,
  getPaymentHistory,
  cancelRecurringPayment,
} from '../controllers/paymentController';

const router = Router();

/**
 * @route POST /api/payments/initiate
 * @desc Initiate a one-time or recurring payment (Stripe or PayPal)
 * @access Authenticated users only
 */
router.post('/initiate', initiatePayment);

/**
 * @route GET /api/payments/history
 * @desc Get payment history for the authenticated user
 * @access Authenticated users only
 */
router.get('/history', getPaymentHistory);

/**
 * @route DELETE /api/payments/recurring/:recurringPaymentId
 * @desc Cancel a recurring payment
 * @access Authenticated users only
 */
router.delete('/recurring/:recurringPaymentId', cancelRecurringPayment);

export default router;