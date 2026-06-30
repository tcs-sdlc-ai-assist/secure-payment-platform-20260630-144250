import React from 'react';

interface NotificationProps {
  type: 'success' | 'error' | 'info';
  message: string;
}

/**
 * Accessible notification component for payment status messages.
 */
const Notification: React.FC<NotificationProps> = ({ type, message }) => {
  let className = 'notification';
  if (type === 'success') className += ' notification-success';
  if (type === 'error') className += ' notification-error';
  if (type === 'info') className += ' notification-info';

  // ARIA role and live region for accessibility
  return (
    <div
      className={className}
      role="alert"
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      tabIndex={0}
    >
      {type === 'success' && <span aria-hidden="true" className="notification-icon">✔️</span>}
      {type === 'error' && <span aria-hidden="true" className="notification-icon">❌</span>}
      {type === 'info' && <span aria-hidden="true" className="notification-icon">ℹ️</span>}
      <span className="notification-message">{message}</span>
    </div>
  );
};

export default Notification;