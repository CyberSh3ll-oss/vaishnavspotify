import React from 'react';
import { WifiOff } from 'lucide-react';

interface StateViewProps {
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export const StateView: React.FC<StateViewProps> = ({ isLoading, error, onRetry }) => {
  if (!isLoading && !error) return null;
  return (
    <div className="state-view">
      {isLoading ? (
        <div className="spinner" aria-label="Loading" />
      ) : (
        <>
          <WifiOff size={34} />
          <p style={{ margin: 0, maxWidth: 300, fontSize: 14 }}>{error}</p>
          <button className="btn-primary" style={{ flex: 'none', padding: '10px 22px' }} onClick={onRetry}>
            Try Again
          </button>
        </>
      )}
    </div>
  );
};
