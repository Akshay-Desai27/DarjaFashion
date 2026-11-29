const fs = require('fs');
const path = require('path');

const directoryPath = path.join(__dirname, '../public/products/kids');
const outputPath = path.join(__dirname, '../src/data/kidsProducts.json');

const products = [];
let idCounter = 1;

try {
  const folders = fs.readdirSync(directoryPath).filter(file => {
    return fs.statSync(path.join(directoryPath, file)).isDirectory();
  });

  folders.forEach(folder => {
    const productPath = path.join(directoryPath, folder);
    const images = fs.readdirSync(productPath)
      .filter(file => file.endsWith('.png') || file.endsWith('.jpg') || file.endsWith('.jpeg'));

    if (images.length > 0) {
      // Create a nice human-readable name from the folder name
      const name = folder.replace(/-/g, ' ');
      
      // Choose a diverse default image that isn't always pink
      const preferredColors = ['Yellow.png', 'Black.png', 'Navy-Blue.png', 'White.png', 'Red.png', 'Green.png', 'Blue.png'];
      let mainImageFile = images[0];
      
      // Try to find a preferred color
      const foundPreferred = images.find(img => preferredColors.includes(img));
      if (foundPreferred) {
        mainImageFile = foundPreferred;
      } else {
        // Find any non-pink color
        const nonPink = images.find(img => !img.toLowerCase().includes('pink'));
        if (nonPink) mainImageFile = nonPink;
      }
      
      products.push({
        id: idCounter++,
        name: name,
        category: 'Kids',
        basePrice: '499', // Base price for a t-shirt
        salePrice: '399', // Randomly decided sale price
        isNew: Math.random() > 0.7, // Randomly mark some as new
        // Map images to the public URL path
        image: `/products/kids/${folder}/${mainImageFile}`, 
        // Store all variants
        variants: images.map(img => ({
          color: img.replace('.png', '').replace('.jpg', '').replace(/-/g, ' '),
          image: `/products/kids/${folder}/${img}`
        }))
      });
    }
  });

  // Ensure data directory exists
  const dataDir = path.dirname(outputPath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  fs.writeFileSync(outputPath, JSON.stringify(products, null, 2));
  console.log('Successfully generated kidsProducts.json with ' + products.length + ' products.');

} catch (err) {
  console.error('Error generating products:', err);
}
