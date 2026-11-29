import { celebrityCaptions } from './celebrityCaptions.js';

// Gallery selection from darja cele.zip. IDs match the original image filenames.
const portraitNumbers = [
  1, 26, 167, 119, 192, 17, 133, 92, 145, 109, 18, 40,
  182, 139, 193, 34, 183, 64, 74, 137, 89, 122, 38, 96,
  170, 99, 146, 5, 84, 69, 97, 187, 8, 174, 82, 31,
  54, 153, 100, 13, 30, 29, 42, 45, 57, 131, 23, 196,
  171, 118, 33, 142, 138, 51, 162, 95, 127,
];

export const celebrities = portraitNumbers.map(number => {
  const basename = `/celebrities/${String(number).padStart(3, '0')}`;
  return {
    number,
    caption: celebrityCaptions.get(number),
    image: `${basename}.webp`,
    thumbnail: `${basename}-grid.webp`,
  };
});

export const featuredCelebrities = [26, 13, 17]
  .map(number => celebrities.find(profile => profile.number === number))
  .filter(Boolean);
