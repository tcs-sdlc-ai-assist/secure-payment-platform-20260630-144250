import React from 'react';

interface PaymentGatewaySelectorProps {
  selectedGateway: 'stripe' | 'paypal' | null;
  onSelect: (gateway: 'stripe' | 'paypal') => void;
}

/**
 * Accessible UI component for selecting a payment gateway.
 */
const PaymentGatewaySelector: React.FC<PaymentGatewaySelectorProps> = ({
  selectedGateway,
  onSelect,
}) => {
  return (
    <fieldset className="gateway-selector" aria-label="Select Payment Gateway">
      <legend tabIndex={0}>Choose Payment Method</legend>
      <div role="radiogroup" aria-labelledby="gateway-group-label">
        <label htmlFor="gateway-stripe" className="gateway-option">
          <input
            type="radio"
            id="gateway-stripe"
            name="paymentGateway"
            value="stripe"
            checked={selectedGateway === 'stripe'}
            onChange={() => onSelect('stripe')}
            aria-checked={selectedGateway === 'stripe'}
            aria-label="Stripe"
          />
          <span>Stripe (Credit/Debit Card)</span>
        </label>
        <label htmlFor="gateway-paypal" className="gateway-option">
          <input
            type="radio"
            id="gateway-paypal"
            name="paymentGateway"
            value="paypal"
            checked={selectedGateway === 'paypal'}
            onChange={() => onSelect('paypal')}
            aria-checked={selectedGateway === 'paypal'}
            aria-label="PayPal"
          />
          <span>PayPal</span>
        </label>
      </div>
    </fieldset>
  );
};

export default PaymentGatewaySelector;