# Secure Payment Platform

A secure, accessible platform enabling authenticated users to make one-time and recurring payments using Stripe or PayPal. The system is PCI DSS compliant, supports accessibility (WCAG 2.1 AA), and provides robust error handling and notifications.

---

## Features

- **One-time & Recurring Payments**: Authenticated users can initiate secure payments via Stripe or PayPal.
- **Multiple Gateways**: Choose between Stripe (credit/debit card) and PayPal.
- **PCI DSS Compliance**: No card data is stored on the platform; all sensitive data is encrypted at rest and in transit.
- **Accessibility**: Payment UI meets WCAG 2.1 AA standards (keyboard navigation, screen reader support).
- **Error Handling & Notifications**: Clear, actionable messages for payment status; email and in-app notifications.
- **Payment History**: Users can view their complete payment history.
- **Automated Recurring Payments**: Schedule and manage recurring payments with user authorization.

---

## Tech Stack

- **Backend**: Node.js (Express), TypeScript
- **Frontend**: React, TypeScript
- **Database**: PostgreSQL
- **Payments**: Stripe SDK, PayPal SDK
- **Notifications**: nodemailer (email)
- **Testing**: Jest, Supertest, jest-axe (accessibility)
- **Deployment**: Docker, Docker Compose
- **Docs**: Swagger (OpenAPI)

---

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/get-started)
- [Docker Compose](https://docs.docker.com/compose/)
- Stripe and PayPal developer accounts for API keys

### Environment Variables

Create `.env` files in `/backend` and `/frontend` as needed.

#### Backend `.env` example:

```
PORT=4000
NODE_ENV=development
DB_HOST=db
DB_PORT=5432
DB_USER=payment_user
DB_PASSWORD=payment_pass
DB_NAME=payment_db
DB_SSL=false

STRIPE_SECRET_KEY=sk_test_...
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_MODE=sandbox

JWT_SECRET=your_jwt_secret

NOTIFY_EMAIL_HOST=smtp.example.com
NOTIFY_EMAIL_PORT=587
NOTIFY_EMAIL_USER=your_email_user
NOTIFY_EMAIL_PASS=your_email_pass
NOTIFY_EMAIL_FROM=Secure Payment Platform <no-reply@payments.com>
NOTIFY_EMAIL_SECURE=false
```

#### Frontend `.env` example:

```
REACT_APP_API_URL=http://localhost:4000
```

---

### Running the Platform (Development)

1. **Clone the repository:**

   ```bash
   git clone https://github.com/your-org/secure-payment-platform.git
   cd secure-payment-platform
   ```

2. **Start all services with Docker Compose:**

   ```bash
   docker-compose up --build
   ```

   - Backend: [http://localhost:4000](http://localhost:4000)
   - Frontend: [http://localhost:3000](http://localhost:3000)
   - PostgreSQL: [localhost:5432](localhost:5432)

3. **API Documentation:**

   - Swagger UI: [http://localhost:4000/api/docs/swagger.yaml](http://localhost:4000/api/docs/swagger.yaml)

---

## Database Migrations

Create the required tables in PostgreSQL:

```sql
-- payment_history table
CREATE TABLE IF NOT EXISTS payment_history (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  currency VARCHAR(3) NOT NULL,
  gateway VARCHAR(16) NOT NULL,
  status VARCHAR(16) NOT NULL,
  transaction_id VARCHAR(255),
  description VARCHAR(255),
  is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  error_message TEXT
);

-- recurring_payments table
CREATE TABLE IF NOT EXISTS recurring_payments (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  currency VARCHAR(3) NOT NULL,
  gateway VARCHAR(16) NOT NULL,
  recurring_interval VARCHAR(16) NOT NULL,
  start_date DATE NOT NULL,
  next_date DATE NOT NULL,
  description VARCHAR(255),
  payment_history_id INTEGER REFERENCES payment_history(id),
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  failure_count INTEGER NOT NULL DEFAULT 0,
  stripe_customer_id VARCHAR(255),
  payment_method_id VARCHAR(255),
  paypal_subscription_id VARCHAR(255)
);
```

---

## Testing

- **Backend:**  
  ```bash
  docker-compose exec backend npm test
  ```
- **Frontend:**  
  ```bash
  docker-compose exec frontend npm test
  ```
- **Accessibility:**  
  ```bash
  docker-compose exec frontend npm run test:accessibility
  ```

---

## Security & Compliance

- **PCI DSS**: No card data is stored or logged. All payment details are handled by Stripe/PayPal SDKs.
- **Encryption**: Sensitive data is encrypted at rest and in transit.
- **Authentication**: All payment actions require JWT authentication.
- **Accessibility**: UI meets WCAG 2.1 AA standards.

---

## API Endpoints

See [backend/docs/swagger.yaml](backend/docs/swagger.yaml) for full API documentation.

---

## Support

For issues or feature requests, please open an issue on GitHub.

---

## License

MIT License