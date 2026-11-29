const fs = require('fs');
const path = require('path');

const imagesDir = './public/products/adults';
const outputFile = './src/data/adultsProducts.js';

let files = [];
try {
  files = fs.readdirSync(imagesDir);
} catch (e) {
  console.error("Could not read images directory", e);
  process.exit(1);
}

// Filter only image files
const imageFiles = files.filter(file => file.match(/\.(png|jpg|jpeg|webp)$/i));

const products = imageFiles.map((file, index) => {
  // Parse filename to name (remove extension and cleanup if needed)
  let name = file.replace(/\.[^/.]+$/, "");
  
  return {
    id: 1000 + index, // Start IDs from 1000 to avoid clash with kids
    name: name,
    category: "Adults",
    basePrice: "999",
    salePrice: "799",
    image: `/products/adults/${file}`
  };
});

const content = `export const mockProducts = ${JSON.stringify(products, null, 2)};\n`;

fs.writeFileSync(outputFile, content, 'utf8');
console.log(`Successfully generated adultsProducts.js with ${products.length} products.`);
