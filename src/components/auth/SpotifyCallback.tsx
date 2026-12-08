import React from 'react';
import { UnifiedCallback } from './UnifiedCallback';

interface SpotifyCallbackProps {
  onComplete: () => void;
}

export const SpotifyCallback: React.FC<SpotifyCallbackProps> = ({ onComplete }) => {
  return <UnifiedCallback onComplete={() => onComplete()} />;
};

export default SpotifyCallback;
