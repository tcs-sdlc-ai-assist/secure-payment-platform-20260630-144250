import React from 'react';
import { render, screen } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import App from '../src/App';
import PaymentForm from '../src/components/PaymentForm';
import PaymentGatewaySelector from '../src/components/PaymentGatewaySelector';
import PaymentHistory from '../src/components/PaymentHistory';
import Notification from '../src/components/Notification';

expect.extend(toHaveNoViolations);

describe('Accessibility Tests for Payment UI', () => {
  it('App should have no accessibility violations', async () => {
    const { container } = render(<App />);
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('PaymentForm should be accessible', async () => {
    const { container } = render(
      <PaymentForm selectedGateway="stripe" onNotification={() => {}} />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('PaymentGatewaySelector should be accessible', async () => {
    const { container } = render(
      <PaymentGatewaySelector selectedGateway={null} onSelect={() => {}} />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('PaymentHistory should be accessible', async () => {
    const { container } = render(
      <PaymentHistory onNotification={() => {}} />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('Notification should be accessible', async () => {
    const { container } = render(
      <Notification type="success" message="Payment successful!" />
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('PaymentForm fields have proper labels and roles', () => {
    render(<PaymentForm selectedGateway="stripe" onNotification={() => {}} />);
    expect(screen.getByLabelText(/Amount/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Currency/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Stripe Payment Method ID/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Pay Now/i })).toBeInTheDocument();
  });

  it('PaymentGatewaySelector radio buttons are keyboard accessible', () => {
    render(<PaymentGatewaySelector selectedGateway={null} onSelect={() => {}} />);
    const stripeRadio = screen.getByLabelText(/Stripe/i);
    const paypalRadio = screen.getByLabelText(/PayPal/i);
    expect(stripeRadio).toBeInTheDocument();
    expect(paypalRadio).toBeInTheDocument();
    stripeRadio.focus();
    expect(stripeRadio).toHaveFocus();
    paypalRadio.focus();
    expect(paypalRadio).toHaveFocus();
  });

  it('PaymentHistory table is accessible', () => {
    render(<PaymentHistory onNotification={() => {}} />);
    expect(screen.getByRole('table', { name: /Payment History/i })).toBeInTheDocument();
  });

  it('Notification uses correct ARIA roles', () => {
    render(<Notification type="error" message="Payment failed!" />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});