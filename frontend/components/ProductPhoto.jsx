import React, { useState } from 'react';
import { productPhotoKey } from '../productPhotos.js';

const photos = import.meta.glob('../assets/products/*.webp', {
  eager: true, query: '?url&no-inline', import: 'default'
});

export default function ProductPhoto({ name, size, children }) {
  const key = productPhotoKey(name);
  const src = key && photos[`../assets/products/${key}.webp`];
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || src === failedSrc) return children;

  return <img src={src} alt="" width={size} height={size} loading="lazy"
    onError={() => setFailedSrc(src)} />;
}
