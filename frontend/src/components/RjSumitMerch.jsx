import '../styles/rj-sumit-merch.css';

const media = '/celebrity-merch/rj-sumit/';
const photos = [
  ['cream-tee-portrait', 'RJ Sumit in the cream printed tee'],
  ['black-tee-portrait', 'RJ Sumit in the black printed tee'],
  ['cream-tee-street', 'The cream tee photographed on a tree-lined street'],
  ['black-tee-side', 'RJ Sumit looking to the side in the black tee'],
  ['cream-tee-print', 'RJ Sumit looking down at the cream tee print'],
  ['black-tee-print', 'RJ Sumit looking down at the black tee print'],
  ['cream-tee-gesture', 'RJ Sumit giving two thumbs up in the cream tee'],
  ['black-tee-profile', 'The black tee in a three-quarter portrait'],
  ['black-tee-gesture', 'RJ Sumit gesturing toward the camera in the black tee'],
  ['staircase', 'RJ Sumit in the cream tee on an outdoor staircase'],
];

export default function RjSumitMerch() {
  return (
    <>
      <section className="sumit-poster" aria-labelledby="sumit-title">
        <div className="sumit-poster-copy">
          <p className="sumit-poster-credit">Darja Fashion × RJ Sumit</p>
          <div>
            <h2 id="sumit-title" className="sumit-poster-title">RJ Sumit Merch</h2>
            <p className="sumit-poster-name">Kolhapur <span>Slangs</span></p>
          </div>
          <a className="sumit-poster-link" href="#rj-sumit-media">Watch the video & view photos</a>
        </div>
        <div className="sumit-poster-photos">
          <img className="sumit-poster-main" src={media + 'black-tee-portrait.webp'}
            alt="RJ Sumit wearing the black Kolhapur Slangs tee" width="1050" height="1400" fetchPriority="high" />
          <img className="sumit-poster-inset" src={media + 'cream-tee-portrait.webp'}
            alt="RJ Sumit wearing the cream Kolhapur Slangs tee" width="900" height="1200" />
        </div>
      </section>

      <section id="rj-sumit-media" className="sumit-media" aria-labelledby="sumit-media-title">
        <div className="container sumit-media-layout">
          <div className="sumit-video">
            <h2 id="sumit-media-title">Kolhapur Slangs video</h2>
            <video controls playsInline preload="none" width="720" height="1280"
              poster={media + 'black-tee-profile.webp'} aria-labelledby="sumit-media-title">
              <source src={media + 'kolhapur-slangs.mp4'} type="video/mp4" />
              <a href={media + 'kolhapur-slangs.mp4'}>Open the RJ Sumit video</a>
            </video>
          </div>
          <div className="sumit-photo-gallery">
            <h2>Photos from the shoot</h2>
            <ul className="sumit-photo-grid">
              {photos.map(([file, alt]) => (
                <li key={file}>
                  <img src={media + file + '.webp'} alt={alt} width="900" height="1200" loading="lazy" decoding="async" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
