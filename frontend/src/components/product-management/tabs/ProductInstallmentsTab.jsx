import React from 'react';
import ProductInstallmentFields from '../ProductInstallmentFields';
import ProductAsaasInstallmentFields from '../ProductAsaasInstallmentFields';

export default function ProductInstallmentsTab({ formData, setFormData }) {
  return (
    <div className="product-tab-content">
      {/* Parcelamento no Cartão de Crédito */}
      <ProductInstallmentFields formData={formData} setFormData={setFormData} />

      {/* Carnê & BolePix Asaas */}
      <ProductAsaasInstallmentFields formData={formData} setFormData={setFormData} />
    </div>
  );
}
