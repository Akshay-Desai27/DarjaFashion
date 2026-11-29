const newArrivalDuration = 15 * 24 * 60 * 60 * 1000;

export function newArrivalEndsAt(product) {
  return product.badge == null && Number.isFinite(product.publishedAt)
    ? product.publishedAt + newArrivalDuration : null;
}

export function getProductBadges(product, now = Date.now()) {
  if (product.badge) return product.badge === 'none' ? [] : [product.badge];
  // Products created before publication dates were recorded use the Sale badge.
  if (typeof product.id === 'string') return [newArrivalEndsAt(product) > now ? 'new' : 'sale'];
  return [...(product.isNew ? ['new'] : []), ...(product.salePrice ? ['sale'] : [])];
}

export const productBadgeLabels = {
  new: 'New Arrival',
  sale: 'Sale',
  'best-seller': 'Best Seller',
};

export function bestSellersFirst(products) {
  return products.toSorted((left, right) =>
    Number(right.badge === 'best-seller') - Number(left.badge === 'best-seller'));
}
