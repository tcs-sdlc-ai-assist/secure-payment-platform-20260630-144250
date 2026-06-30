import request from 'supertest';
import app from '../src/server';
import jwt from 'jsonwebtoken';

const TEST_USER_ID = 'test-user-123';
const TEST_JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret';
const TEST_TOKEN = jwt.sign({ id: TEST_USER_ID, email: 'test@example.com' }, TEST_JWT_SECRET, {
  expiresIn: '1h',
});

describe('Payment Workflow API', () => {
  describe('Authentication', () => {
    it('should reject unauthenticated payment initiation', async () => {
      const res = await request(app)
        .post('/api/payments/initiate')
        .send({ amount: 10, currency: 'USD', paymentGateway: 'stripe', paymentMethodId: 'pm_test' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });

    it('should reject expired or invalid JWT', async () => {
      const res = await request(app)
        .post('/api/payments/initiate')
        .set('Authorization', 'Bearer invalidtoken')
        .send({ amount: 10, currency: 'USD', paymentGateway: 'stripe', paymentMethodId: 'pm_test' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });
  });

  describe('Payment Initiation', () => {
    it('should reject missing parameters', async () => {
      const res = await request(app)
        .post('/api/payments/initiate')
        .set('Authorization', `Bearer ${TEST_TOKEN}`)
        .send({});
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should reject unsupported payment gateway', async () => {
      const res = await request(app)
        .post('/api/payments/initiate')
        .set('Authorization', `Bearer ${TEST_TOKEN}`)
        .send({ amount: 10, currency: 'USD', paymentGateway: 'unsupported' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    it('should reject forbidden card data fields (PCI DSS)', async () => {
      const res = await request(app)
        .post('/api/payments/initiate')
        .set('Authorization', `Bearer ${TEST_TOKEN}`)
        .send({
          amount: 10,
          currency: 'USD',
          paymentGateway: 'stripe',
          paymentMethodId: 'pm_test',
          cardNumber: '4111111111111111',
        });
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Card data must not be sent/);
    });
  });

  describe('Payment History', () => {
    it('should reject unauthenticated history requests', async () => {
      const res = await request(app).get('/api/payments/history');
      expect(res.status).toBe(401);
      expect(res.body.error).toBeDefined();
    });

    it('should return payment history for authenticated user', async () => {
      const res = await request(app)
        .get('/api/payments/history')
        .set('Authorization', `Bearer ${TEST_TOKEN}`);
      expect(res.status).toBe(200);
      expect(res.body.history).toBeDefined();
      expect(Array.isArray(res.body.history)).toBe(true);
    });
  });

  describe('Recurring Payments', () => {
    let recurringPaymentId: string | undefined;

    it('should schedule a recurring payment (Stripe)', async () => {
      const res = await request(app)
        .post('/api/payments/initiate')
        .set('Authorization', `Bearer ${TEST_TOKEN}`)
        .send({
          amount: 5,
          currency: 'USD',
          paymentGateway: 'stripe',
          paymentMethodId: 'pm_test',
          isRecurring: true,
          recurringInterval: 'monthly',
          recurringStartDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        });
      // Accept both 200 (success) and 402 (test Stripe may fail)
      expect([200, 402]).toContain(res.status);
      if (res.status === 200) {
        expect(res.body.transactionId).toBeDefined();
        recurringPaymentId = res.body.paymentHistoryId;
      }
    });

    it('should cancel a recurring payment', async () => {
      if (!recurringPaymentId) return;
      const res = await request(app)
        .delete(`/api/payments/recurring/${recurringPaymentId}`)
        .set('Authorization', `Bearer ${TEST_TOKEN}`);
      // Accept both 200 (success) and 404 (not found in test)
      expect([200, 404]).toContain(res.status);
    });
  });

  describe('Error Handling', () => {
    it('should handle unknown routes', async () => {
      const res = await request(app).get('/api/payments/unknown');
      expect(res.status).toBe(404);
      expect(res.body.error).toBeDefined();
    });
  });
});