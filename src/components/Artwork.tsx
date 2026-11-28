import React, { useState } from 'react';
import { Music } from 'lucide-react';

interface ArtworkProps {
  src?: string;
  alt: string;
  size?: number;
  radius?: number;
  circle?: boolean;
  className?: string;
}

export const Artwork = React.memo(function Artwork({
  src,
  alt,
  size,
  radius = 12,
  circle = false,
  className = '',
}: ArtworkProps) {
  const [failed, setFailed] = useState(false);

  const style: React.CSSProperties = {
    width: size ? `${size}px` : '100%',
    height: size ? `${size}px` : '100%',
    borderRadius: circle ? '50%' : `${radius}px`,
  };

  return (
    <div className={`artwork ${className}`} style={style}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <Music size={size ? Math.max(18, Math.round(size * 0.36)) : 40} className="artwork-placeholder" />
      )}
    </div>
  );
});
