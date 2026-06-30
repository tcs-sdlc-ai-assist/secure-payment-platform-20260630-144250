import React, { useEffect, useState } from 'react';

interface PaymentHistoryEntry {
  id: string;
  amount: number;
  currency: string;
  gateway: string;
  status: 'success' | 'failed';
  transactionId: string | null;
  description?: string;
  isRecurring: boolean;
  createdAt: string;
  errorMessage?: string | null;
}

interface PaymentHistoryProps {
  onNotification: (type: 'success' | 'error' | 'info', message: string) => void;
}

/**
 * Displays the authenticated user's payment history.
 * Accessible table with keyboard navigation and screen reader support.
 */
const PaymentHistory: React.FC<PaymentHistoryProps> = ({ onNotification }) => {
  const [history, setHistory] = useState<PaymentHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/payments/history', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.history)) {
          setHistory(data.history);
        } else {
          setError(data.error || 'Failed to fetch payment history.');
          onNotification('error', data.error || 'Failed to fetch payment history.');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch payment history.');
        onNotification('error', err.message || 'Failed to fetch payment history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
    // eslint-disable-next-line
  }, []);

  return (
    <div className="payment-history" aria-live="polite">
      {loading && <p>Loading payment history...</p>}
      {error && (
        <div className="form-error" role="alert" tabIndex={0}>
          {error}
        </div>
      )}
      {!loading && !error && (
        <table className="history-table" aria-label="Payment History">
          <caption className="sr-only">Your payment history</caption>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Amount</th>
              <th scope="col">Currency</th>
              <th scope="col">Gateway</th>
              <th scope="col">Status</th>
              <th scope="col">Recurring</th>
              <th scope="col">Description</th>
              <th scope="col">Transaction ID</th>
              <th scope="col">Error</th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 && (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center' }}>
                  No payment history found.
                </td>
              </tr>
            )}
            {history.map(entry => (
              <tr key={entry.id}>
                <td>{new Date(entry.createdAt).toLocaleString()}</td>
                <td>{entry.amount.toFixed(2)}</td>
                <td>{entry.currency}</td>
                <td>{entry.gateway}</td>
                <td>
                  <span
                    className={`status-badge status-${entry.status}`}
                    aria-label={entry.status === 'success' ? 'Success' : 'Failed'}
                  >
                    {entry.status === 'success' ? '✔️' : '❌'}
                  </span>
                </td>
                <td>{entry.isRecurring ? 'Yes' : 'No'}</td>
                <td>{entry.description || '-'}</td>
                <td>
                  {entry.transactionId ? (
                    <span title={entry.transactionId}>{entry.transactionId}</span>
                  ) : (
                    '-'
                  )}
                </td>
                <td>
                  {entry.status === 'failed' && entry.errorMessage
                    ? entry.errorMessage
                    : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default PaymentHistory;