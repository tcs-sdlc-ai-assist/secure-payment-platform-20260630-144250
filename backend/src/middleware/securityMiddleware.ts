import { Request, Response, NextFunction } from 'express';
import { body, validationResult } from 'express-validator';
import { logger } from '../utils/logger';

/**
 * Middleware for input validation and PCI DSS compliance.
 * - Validates payment initiation payloads.
 * - Ensures no card data is stored or logged.
 * - Sanitizes input to prevent injection attacks.
 */
export const securityMiddleware = [
  // Only validate payment initiation requests
  (req: Request, res: Response, next: NextFunction) => {
    if (
      req.path === '/api/payments/initiate' &&
      req.method === 'POST'
    ) {
      // Validate fields
      return [
        body('amount')
          .isFloat({ gt: 0 })
          .withMessage('Amount must be a positive number.'),
        body('currency')
          .isString()
          .isLength({ min: 3, max: 3 })
          .withMessage('Currency must be a 3-letter code.'),
        body('paymentGateway')
          .isIn(['stripe', 'paypal'])
          .withMessage('Payment gateway must be stripe or paypal.'),
        body('paymentMethodId')
          .optional()
          .isString()
          .withMessage('Payment method ID must be a string.'),
        body('paypalOrderId')
          .optional()
          .isString()
          .withMessage('PayPal order ID must be a string.'),
        body('isRecurring')
          .optional()
          .isBoolean()
          .withMessage('isRecurring must be a boolean.'),
        body('recurringInterval')
          .optional()
          .isIn(['daily', 'weekly', 'monthly', 'yearly'])
          .withMessage('Invalid recurring interval.'),
        body('recurringStartDate')
          .optional()
          .isISO8601()
          .withMessage('recurringStartDate must be a valid date.'),
        body('description')
          .optional()
          .isString()
          .isLength({ max: 255 })
          .withMessage('Description too long.'),
      ](req, res, next);
    }
    next();
  },

  // Validate and sanitize input, enforce PCI DSS compliance
  (req: Request, res: Response, next: NextFunction) => {
    // Check for card data in payload (PCI DSS: never store card data)
    if (req.body && typeof req.body === 'object') {
      const forbiddenFields = ['cardNumber', 'cvv', 'expiry', 'card'];
      for (const field of forbiddenFields) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
          logger.warn(`Attempt to send forbidden card data field: ${field}`);
          return res.status(400).json({
            error: 'Card data must not be sent to or stored on the platform (PCI DSS compliance).',
          });
        }
      }
    }

    // Validate input
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      logger.warn('Input validation failed:', errors.array());
      return res.status(422).json({ errors: errors.array() });
    }

    // Sanitize all string fields to prevent injection attacks
    if (req.body && typeof req.body === 'object') {
      for (const key in req.body) {
        if (
          typeof req.body[key] === 'string' &&
          Object.prototype.hasOwnProperty.call(req.body, key)
        ) {
          req.body[key] = req.body[key].replace(/[<>$;]/g, '');
        }
      }
    }

    next();
  },
];