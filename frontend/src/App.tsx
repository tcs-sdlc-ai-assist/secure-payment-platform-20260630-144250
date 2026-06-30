import React, { useState } from 'react';
import PaymentForm from './components/PaymentForm';
import PaymentHistory from './components/PaymentHistory';
import Notification from './components/Notification';
import PaymentGatewaySelector from './components/PaymentGatewaySelector';

// Main App component for Secure Payment Platform frontend
const App: React.FC = () => {
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const [selectedGateway, setSelectedGateway] = useState<'stripe' | 'paypal' | null>(null);

  // Handler for payment status notifications
  const handleNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ type, message });
    // Auto-dismiss notification after 5 seconds
    setTimeout(() => setNotification(null), 5000);
  };

  // Handler for payment gateway selection
  const handleGatewaySelect = (gateway: 'stripe' | 'paypal') => {
    setSelectedGateway(gateway);
  };

  return (
    <div className="app-container" role="main">
      <header>
        <h1 tabIndex={0}>Secure Payment Platform</h1>
      </header>
      <main>
        <section aria-labelledby="payment-section-title">
          <h2 id="payment-section-title" tabIndex={0}>
            Make a Payment
          </h2>
          <PaymentGatewaySelector
            selectedGateway={selectedGateway}
            onSelect={handleGatewaySelect}
          />
          <PaymentForm
            selectedGateway={selectedGateway}
            onNotification={handleNotification}
          />
        </section>
        <section aria-labelledby="history-section-title">
          <h2 id="history-section-title" tabIndex={0}>
            Payment History
          </h2>
          <PaymentHistory onNotification={handleNotification} />
        </section>
      </main>
      {notification && (
        <Notification type={notification.type} message={notification.message} />
      )}
      <footer>
        <p>
          &copy; {new Date().getFullYear()} Secure Payment Platform. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default App;