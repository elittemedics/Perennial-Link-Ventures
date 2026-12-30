export function getProductFallbackImage(title?: string | null, category?: string | null) {
  const productText = `${title || ''} ${category || ''}`;
  return /build|construction|property|real\s?estate|p\.?p\.?e\b/i.test(productText)
    ? '/images/product-construction-placeholder.svg'
    : '/images/product-placeholder.svg';
}
