import { useState } from 'react';

export default function CelebrityPortrait({ profile, eager = false }) {
  const [failedSource, setFailedSource] = useState(null);

  const source = eager ? profile.image : profile.thumbnail ?? profile.image;

  return (
    <span className="celebrity-portrait">
      {source && source !== failedSource && (
        <img
          src={source}
          srcSet={profile.srcSet}
          sizes={eager ? '360px' : '(max-width: 560px) 45vw, (max-width: 900px) 30vw, 280px'}
          alt={profile.alt ?? (profile.name ? `Portrait of ${profile.name}` : profile.caption)}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailedSource(source)}
        />
      )}
    </span>
  );
}
