import React from 'react';
import { HeroBanner } from '../store/HeroBanner';
import { CuratedHighlights } from '../store/CuratedHighlights';
import { ProductGrid } from '../store/ProductGrid';

export const HomePage: React.FC = () => {
  return (
    <div className="animate-in fade-in duration-200">
      <HeroBanner />
      <CuratedHighlights />
      <ProductGrid isHomePreview />
    </div>
  );
};
