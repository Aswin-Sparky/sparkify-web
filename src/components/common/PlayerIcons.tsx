import React from 'react';

interface SkipIconProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

/**
 * Authentic Spotify-spec Previous Track Icon (Skip Back)
 * Uses Spotify's official continuous vector path with integrated vertical end-bar.
 */
export const SkipBackIcon: React.FC<SkipIconProps> = ({
  className = 'size-5',
  ...props
}) => (
  <svg
    role="img"
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="currentColor"
    className={className}
    {...props}
  >
    <path d="M3.3 1a.7.7 0 0 1 .7.7v5.15L13.95 1.107A.7.7 0 0 1 15 1.712v12.576a.7.7 0 0 1-1.05.605L4 9.15v5.15a.7.7 0 0 1-1.4 0V1.7a.7.7 0 0 1 .7-.7z" />
  </svg>
);

/**
 * Authentic Spotify-spec Next Track Icon (Skip Forward)
 * Uses Spotify's official continuous vector path with integrated vertical end-bar.
 */
export const SkipForwardIcon: React.FC<SkipIconProps> = ({
  className = 'size-5',
  ...props
}) => (
  <svg
    role="img"
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="currentColor"
    className={className}
    {...props}
  >
    <path d="M12.7 1a.7.7 0 0 0-.7.7v5.15L2.05 1.107A.7.7 0 0 0 1 1.712v12.576a.7.7 0 0 0 1.05.605L12 9.15v5.15a.7.7 0 0 0 1.4 0V1.7a.7.7 0 0 0-.7-.7z" />
  </svg>
);
