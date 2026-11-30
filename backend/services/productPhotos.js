const sharp = require('sharp');

function photoPipeline(image) {
  return sharp(image, { limitInputPixels: 40_000_000 }).rotate();
}

function toThumbnail(pipeline) {
  return pipeline.resize({ width: 512, height: 640, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 }).toBuffer();
}

async function productPhoto(image, withThumbnail = false) {
  const pipeline = photoPipeline(image);
  const full = await pipeline.clone()
    .resize({ width: 1440, height: 1800, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86 }).toBuffer();
  return { image: full, mime: 'image/webp', thumbnail: withThumbnail ? await toThumbnail(pipeline) : null };
}

const pendingThumbnails = new Map();

function legacyThumbnail(key, image, save) {
  if (!pendingThumbnails.has(key)) {
    const task = toThumbnail(photoPipeline(image)).then(async thumbnail => {
      await save(thumbnail);
      return thumbnail;
    }).finally(() => pendingThumbnails.delete(key));
    pendingThumbnails.set(key, task);
  }
  return pendingThumbnails.get(key);
}

module.exports = { productPhoto, legacyThumbnail };
