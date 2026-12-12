import React from 'react';
import { Sliders, Target } from 'lucide-react';
import ProductRequirementFields from '../ProductRequirementFields';
import ProductPixelFields from '../ProductPixelFields';

export default function ProductCheckoutPixelsTab({ formData, setFormData }) {
  return (
    <div className="product-tab-content">
      {/* Requisitos dos Campos do Checkout */}
      <div>
        <div className="product-tab-section-header">
          <Sliders size={15} color="#0284c7" />
          <span className="product-tab-section-title">Campos & Requisitos do Checkout</span>
        </div>
        <div style={{ marginTop: '10px' }}>
          <ProductRequirementFields formData={formData} setFormData={setFormData} />
        </div>
      </div>

      {/* Pixels de Rastreamento */}
      <div style={{ marginTop: '6px', paddingTop: '12px', borderTop: '1px solid #f1f5f9' }}>
        <div className="product-tab-section-header">
          <Target size={15} color="#0284c7" />
          <span className="product-tab-section-title">Pixels de Rastreamento & Conversão</span>
        </div>
        <div style={{ marginTop: '10px' }}>
          <ProductPixelFields formData={formData} setFormData={setFormData} />
        </div>
      </div>
    </div>
  );
}
