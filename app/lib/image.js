/** Helpers for responsive CMS images (srcset up to 4K). */

export function srcSetOf(image) {
  if (!image?.srcset?.length) return image?.url ? `${image.url} ${image.width || 1600}w` : '';
  return image.srcset.map(({ url, width }) => `${url} ${width}w`).join(', ');
}

/** Props for the <Image> component from a CMS image object. */
export function imageProps(image, sizes) {
  if (!image) return null;
  return {
    src: image.srcset?.[Math.min(1, image.srcset.length - 1)]?.url || image.url,
    srcSet: srcSetOf(image),
    placeholder: image.placeholder || undefined,
    width: image.width,
    height: image.height,
    alt: image.alt || '',
    sizes,
  };
}
