const { mkdir, readFile } = require('node:fs/promises');
const { join } = require('node:path');
const sharp = require('sharp');

async function build() {
  const frontend = join(__dirname, '../../frontend');
  const publicDir = join(frontend, 'public');
  const { mockProducts } = await import('../../frontend/src/data/adultsProducts.js');
  const kids = JSON.parse(await readFile(join(frontend, 'src/data/kidsProducts.json'), 'utf8'));
  const target = join(publicDir, 'products/thumbs');
  await mkdir(target, { recursive: true });

  for (const { id, image } of [...mockProducts, ...kids]) {
    await sharp(join(publicDir, image)).rotate().resize({
      width: 512, height: 640, fit: 'inside', withoutEnlargement: true,
    }).webp({ quality: 80 }).toFile(join(target, id + '.webp'));
  }
}

build().catch(error => { console.error(error.message); process.exitCode = 1; });
