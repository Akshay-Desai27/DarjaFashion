const fs = require('fs');

const filePath = './src/data/kidsProducts.json';
const rawData = fs.readFileSync(filePath, 'utf8');
let products = JSON.parse(rawData);
let updateCount = 0;

products = products.map(product => {
  if (product.variants && product.variants.length > 0) {
    // Filter out the 'Black' color so we don't pick it anymore
    const nonBlackVariants = product.variants.filter(v => v.color.toLowerCase() !== 'black');
    
    // If there are non-black variants, pick a random one from them
    // Otherwise fallback to the whole variants array
    const options = nonBlackVariants.length > 0 ? nonBlackVariants : product.variants;
    
    const randomIndex = Math.floor(Math.random() * options.length);
    product.image = options[randomIndex].image;
    updateCount++;
  }
  return product;
});

fs.writeFileSync(filePath, JSON.stringify(products, null, 2), 'utf8');
console.log(`Successfully updated kidsProducts.json. Processed ${updateCount} products. Excluded Black where possible.`);
