import React, { useState, FormEvent } from 'react';

interface PaymentFormProps {
  selectedGateway: 'stripe' | 'paypal' | null;
  onNotification: (type: 'success' | 'error' | 'info', message: string) => void;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ selectedGateway, onNotification }) => {
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [description, setDescription] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
  const [recurringStartDate, setRecurringStartDate] = useState('');
  const [paymentMethodId, setPaymentMethodId] = useState('');
  const [paypalOrderId, setPaypalOrderId] = useState('');
  const [loading, setLoading] = useState(false);

  // Accessibility: focus management
  const [formError, setFormError] = useState<string | null>(null);

  // Helper to reset form
  const resetForm = () => {
    setAmount('');
    setCurrency('USD');
    setDescription('');
    setIsRecurring(false);
    setRecurringInterval('monthly');
    setRecurringStartDate('');
    setPaymentMethodId('');
    setPaypalOrderId('');
    setFormError(null);
  };

  // Handle form submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Basic client-side validation
    if (!selectedGateway) {
      setFormError('Please select a payment gateway.');
      return;
    }
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      setFormError('Please enter a valid amount.');
      return;
    }
    if (selectedGateway === 'stripe' && !paymentMethodId) {
      setFormError('Please enter your Stripe Payment Method ID.');
      return;
    }
    if (selectedGateway === 'paypal' && !paypalOrderId) {
      setFormError('Please enter your PayPal Order ID.');
      return;
    }
    if (isRecurring && !recurringStartDate) {
      setFormError('Please select a start date for recurring payments.');
      return;
    }

    setLoading(true);

    try {
      // Build payload
      const payload: any = {
        amount: Number(amount),
        currency,
        paymentGateway: selectedGateway,
        description,
        isRecurring,
      };
      if (selectedGateway === 'stripe') {
        payload.paymentMethodId = paymentMethodId;
      }
      if (selectedGateway === 'paypal') {
        payload.paypalOrderId = paypalOrderId;
      }
      if (isRecurring) {
        payload.recurringInterval = recurringInterval;
        payload.recurringStartDate = recurringStartDate;
      }

      // Send payment request to backend
      const token = localStorage.getItem('token'); // JWT for authentication
      const res = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        onNotification('success', data.message || 'Payment successful.');
        resetForm();
      } else {
        onNotification('error', data.error || 'Payment failed.');
      }
    } catch (err: any) {
      onNotification('error', err.message || 'An error occurred during payment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="payment-form" onSubmit={handleSubmit} aria-label="Payment Form">
      <fieldset disabled={loading} aria-busy={loading}>
        <legend tabIndex={0}>Payment Details</legend>
        <div className="form-group">
          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            name="amount"
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={e => setAmount(e.target.value)}
            aria-required="true"
            aria-invalid={!!formError && !amount}
          />
        </div>
        <div className="form-group">
          <label htmlFor="currency">Currency</label>
          <select
            id="currency"
            name="currency"
            value={currency}
            onChange={e => setCurrency(e.target.value)}
            aria-required="true"
          >
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            {/* Add more currencies as needed */}
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="description">Description (optional)</label>
          <input
            id="description"
            name="description"
            type="text"
            maxLength={255}
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>
            <input
              id="isRecurring"
              name="isRecurring"
              type="checkbox"
              checked={isRecurring}
              onChange={e => setIsRecurring(e.target.checked)}
            />
            Recurring Payment
          </label>
        </div>
        {isRecurring && (
          <>
            <div className="form-group">
              <label htmlFor="recurringInterval">Recurring Interval</label>
              <select
                id="recurringInterval"
                name="recurringInterval"
                value={recurringInterval}
                onChange={e =>
                  setRecurringInterval(e.target.value as 'daily' | 'weekly' | 'monthly' | 'yearly')
                }
                aria-required="true"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="recurringStartDate">Start Date</label>
              <input
                id="recurringStartDate"
                name="recurringStartDate"
                type="date"
                required
                value={recurringStartDate}
                onChange={e => setRecurringStartDate(e.target.value)}
                aria-required="true"
              />
            </div>
          </>
        )}
        {selectedGateway === 'stripe' && (
          <div className="form-group">
            <label htmlFor="paymentMethodId">Stripe Payment Method ID</label>
            <input
              id="paymentMethodId"
              name="paymentMethodId"
              type="text"
              required
              value={paymentMethodId}
              onChange={e => setPaymentMethodId(e.target.value)}
              aria-required="true"
              aria-describedby="stripe-help"
            />
            <small id="stripe-help">
              Enter your Stripe Payment Method ID. Card details are handled securely by Stripe.
            </small>
          </div>
        )}
        {selectedGateway === 'paypal' && (
          <div className="form-group">
            <label htmlFor="paypalOrderId">PayPal Order ID</label>
            <input
              id="paypalOrderId"
              name="paypalOrderId"
              type="text"
              required
              value={paypalOrderId}
              onChange={e => setPaypalOrderId(e.target.value)}
              aria-required="true"
              aria-describedby="paypal-help"
            />
            <small id="paypal-help">
              Enter your PayPal Order ID. You will be redirected to PayPal to complete payment.
            </small>
          </div>
        )}
        {formError && (
          <div className="form-error" role="alert" tabIndex={0}>
            {formError}
          </div>
        )}
        <button
          type="submit"
          className="submit-btn"
          disabled={loading}
          aria-disabled={loading}
        >
          {loading ? 'Processing...' : isRecurring ? 'Schedule Payment' : 'Pay Now'}
        </button>
      </fieldset>
    </form>
  );
};

export default PaymentForm;