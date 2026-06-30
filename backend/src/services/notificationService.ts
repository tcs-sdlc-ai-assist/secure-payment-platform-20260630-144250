import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';

// Configure nodemailer transporter for email notifications
const transporter = nodemailer.createTransport({
  host: process.env.NOTIFY_EMAIL_HOST,
  port: Number(process.env.NOTIFY_EMAIL_PORT) || 587,
  secure: process.env.NOTIFY_EMAIL_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.NOTIFY_EMAIL_USER,
    pass: process.env.NOTIFY_EMAIL_PASS,
  },
});

// Utility to send an email
async function sendEmail(to: string, subject: string, html: string): Promise<void> {
  try {
    await transporter.sendMail({
      from: process.env.NOTIFY_EMAIL_FROM || '"Secure Payment Platform" <no-reply@payments.com>',
      to,
      subject,
      html,
    });
    logger.info(`Notification email sent to ${to}: ${subject}`);
  } catch (err) {
    logger.error('Failed to send notification email:', err);
  }
}

// Dummy user email lookup (replace with real user lookup in production)
async function getUserEmail(userId: string): Promise<string> {
  // TODO: Integrate with user service or database
  return `${userId}@example.com`;
}

export const notificationService = {
  /**
   * Notify user of successful payment (email and in-app).
   */
  async sendPaymentSuccessNotification(
    userId: string,
    details: {
      amount: number;
      currency: string;
      gateway: string;
      description?: string;
      isRecurring?: boolean;
    }
  ): Promise<void> {
    const email = await getUserEmail(userId);
    const subject = details.isRecurring
      ? 'Recurring Payment Successful'
      : 'Payment Successful';
    const html = `
      <h2>${subject}</h2>
      <p>Your payment of <b>${details.amount} ${details.currency.toUpperCase()}</b> via <b>${details.gateway}</b> was successful.</p>
      ${details.description ? `<p>Description: ${details.description}</p>` : ''}
      ${details.isRecurring ? '<p>This is part of a recurring payment schedule.</p>' : ''}
      <p>Thank you for using Secure Payment Platform.</p>
    `;
    await sendEmail(email, subject, html);
    // TODO: Add in-app notification logic if needed
  },

  /**
   * Notify user of failed payment (email and in-app).
   */
  async sendPaymentFailureNotification(
    userId: string,
    details: {
      amount: number;
      currency: string;
      gateway: string;
      description?: string;
      isRecurring?: boolean;
      error: string;
    }
  ): Promise<void> {
    const email = await getUserEmail(userId);
    const subject = details.isRecurring
      ? 'Recurring Payment Failed'
      : 'Payment Failed';
    const html = `
      <h2>${subject}</h2>
      <p>Your payment of <b>${details.amount} ${details.currency.toUpperCase()}</b> via <b>${details.gateway}</b> failed.</p>
      ${details.description ? `<p>Description: ${details.description}</p>` : ''}
      <p>Error: ${details.error}</p>
      ${details.isRecurring ? '<p>This was part of a recurring payment schedule.</p>' : ''}
      <p>Please check your payment details or contact support if you need assistance.</p>
    `;
    await sendEmail(email, subject, html);
    // TODO: Add in-app notification logic if needed
  },

  /**
   * Notify user when a recurring payment is cancelled.
   */
  async sendRecurringPaymentCancelledNotification(
    userId: string,
    details: {
      recurringPaymentId: string;
      amount: number;
      currency: string;
      gateway: string;
      description?: string;
    }
  ): Promise<void> {
    const email = await getUserEmail(userId);
    const subject = 'Recurring Payment Cancelled';
    const html = `
      <h2>Recurring Payment Cancelled</h2>
      <p>Your recurring payment (ID: <b>${details.recurringPaymentId}</b>) for <b>${details.amount} ${details.currency.toUpperCase()}</b> via <b>${details.gateway}</b> has been cancelled.</p>
      ${details.description ? `<p>Description: ${details.description}</p>` : ''}
      <p>If this was a mistake, you can set up a new recurring payment at any time.</p>
    `;
    await sendEmail(email, subject, html);
    // TODO: Add in-app notification logic if needed
  },
};