const getColorHex = (colorName) => {
  const map = {
    'baby pink': '#F4C2C2',
    'black': '#000000',
    'blue': '#0000FF',
    'green': '#008000',
    'lilac': '#C8A2C8',
    'navy blue': '#000080',
    'navy': '#000080',
    'red': '#FF0000',
    'royal blue': '#4169E1',
    'sky blue': '#87CEEB',
    'white': '#FFFFFF',
    'yellow': '#FFFF00',
    'maroon': '#800000',
    'grey': '#808080'
  };
  return map[colorName.toLowerCase()] || '#cccccc';
};

const baseColors = (product) => product.variants && product.variants.length > 0 
  ? product.variants.map(v => ({ name: v.color, hex: getColorHex(v.color) }))
  : [
      { name: 'White', hex: '#FFFFFF' },
      { name: 'Black', hex: '#000000' },
      { name: 'Red', hex: '#FF0000' },
      { name: 'Maroon', hex: '#800000' },
      { name: 'Bottle green', hex: '#006A4E' },
      { name: 'Navy blue', hex: '#000080' },
      { name: 'Ocean blue', hex: '#0077BE' },
      { name: 'Yellow', hex: '#FFFF00' },
      { name: 'Grey', hex: '#808080' },
      { name: 'Peach', hex: '#FFE5B4' }
    ];

export const getProductColors = product => {
  const colors = new Map(baseColors(product).map(entry => [entry.name.toLowerCase(), entry]));
  for (const photo of product.colorPhotos ?? []) {
    colors.set(photo.color.toLowerCase(), { name: photo.color, hex: getColorHex(photo.color) });
  }
  return [...colors.values()];
};

export const getProductColorPreview = (product, selectedColor) => {
  const color = selectedColor?.toLowerCase();
  const photo = product.colorPhotos?.find(({ color: name }) => name.toLowerCase() === color);
  const variant = product.variants?.find(({ color: name }) => name.toLowerCase() === color);
  const customColor = !product.variants && color && color !== 'white'
    ? getProductColors(product).find(({ name }) => name.toLowerCase() === color)
    : undefined;

  return {
    image: photo?.image || variant?.image || (customColor ? '/products/adults/blank_tshirt.jpg' : product.image),
    backgroundColor: photo ? undefined : customColor?.hex,
  };
};
