import React from 'react';
import ProductPhoto from './ProductPhoto.jsx';
import Icon from './Icon.jsx';

export default function Ingredient({ name, size = 30, children }) {
  return (
    <span className="ingredient">
      <ProductPhoto name={name} size={size}><Icon name="box" size={size * .72} /></ProductPhoto>
      <span>{children ?? name}</span>
    </span>
  );
}
