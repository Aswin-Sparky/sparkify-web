import React from 'react';
import { Heart } from 'lucide-react';
import type { Track } from '../../types/music';
import { useLikedSongs } from '../../hooks/useLikedSongs';

export interface LikeButtonProps {
  track: Track | null | undefined;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showOnHoverOnly?: boolean;
  title?: string;
  ariaLabel?: string;
}

export const LikeButton: React.FC<LikeButtonProps> = ({
  track,
  size = 'md',
  className = '',
  showOnHoverOnly = false,
  title,
  ariaLabel,
}) => {
  const { isLiked, toggleLike } = useLikedSongs();

  if (!track || !track.id) {
    return null;
  }

  const liked = isLiked(track.id);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    toggleLike(track);
  };

  const sizeClasses = {
    sm: {
      btn: 'size-7',
      icon: 'size-3.5',
    },
    md: {
      btn: 'size-8',
      icon: 'size-4.5 sm:size-5',
    },
    lg: {
      btn: 'size-10',
      icon: 'size-6.5',
    },
  }[size];

  const hoverClasses =
    showOnHoverOnly && !liked
      ? 'opacity-0 group-hover:opacity-100'
      : 'opacity-100';

  const defaultTitle = liked ? 'Remove from Liked Songs' : 'Save to Liked Songs';

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`grid ${sizeClasses.btn} place-items-center rounded-full transition-all active:scale-90 cursor-pointer ${
        liked
          ? 'text-[#1ed760]'
          : 'text-spotify-subdued hover:text-white'
      } ${hoverClasses} ${className}`}
      title={title || defaultTitle}
      aria-label={ariaLabel || (liked ? 'Liked' : 'Like')}
      data-testid="like-button"
      data-liked={liked ? 'true' : 'false'}
    >
      <Heart
        className={`${sizeClasses.icon} transition-colors ${
          liked
            ? 'fill-[#1ed760] text-[#1ed760]'
            : 'stroke-[2] text-current'
        }`}
      />
    </button>
  );
};

export default LikeButton;

