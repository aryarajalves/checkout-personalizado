import React, { useState } from 'react';
import { Tag, Plus, Trash2, X, Check, Copy, Star } from 'lucide-react';
import CreateOfferModal from './CreateOfferModal';
import ConfirmDeleteOfferModal from './ConfirmDeleteOfferModal';

export default function ProductOffersModal({
  isOpen,
  product,
  loading,
  copiedSlug,
  onCopyLink,
  onCreateOffer,
  onUpdateOffer,
  onDeleteOffer,
  onClose,
}) {
  const [isCreateOfferOpen, setIsCreateOfferOpen] = useState(false);
  const [offerToDelete, setOfferToDelete] = useState(null);

  if (!isOpen || !product) return null;

  const offers = product.offers || [];

  const formatBRL = (val) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const handleConfirmDelete = () => {
    if (offerToDelete) {
      onDeleteOffer(product.id, offerToDelete.id);
      setOfferToDelete(null);
    }
  };

  return (
    <>
      <div
        className="modal-backdrop-custom modal-overlay"
        data-testid="product-offers-modal-backdrop"
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
        }}
      >
        <div
          className="product-modal-dialog"
          data-testid="product-offers-modal"
          onClick={(e) => e.stopPropagation()}
          style={{ maxWidth: '640px', width: '92%' }}
        >
          {/* Cabeçalho */}
          <div className="product-modal-header">
            <div className="product-modal-title-group">
              <div className="product-modal-icon-badge blue">
                <Tag size={22} />
              </div>
              <div>
                <h3 className="product-modal-title">
                  Ofertas & Preços: {product.name}
                </h3>
                <span className="product-modal-subtitle">
                  O mesmo produto pode ter múltiplos preços, planos e links de checkout exclusivos
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="product-modal-close-btn"
              title="Fechar modal"
              data-testid="close-offers-modal-btn"
            >
              <X size={20} />
            </button>
          </div>

          {/* Lista de Ofertas Existentes */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <span style={{ fontSize: '14px', color: '#0f172a', fontWeight: 600 }}>
                Ofertas Cadastradas ({offers.length})
              </span>
              <button
                type="button"
                className="primary-action-btn"
                onClick={() => setIsCreateOfferOpen(true)}
                style={{ padding: '7px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                data-testid="open-add-offer-btn"
              >
                <Plus size={15} />
                <span>Nova Oferta / Preço</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '55vh', overflowY: 'auto' }}>
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="split-recipient-card"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '14px 16px',
                    backgroundColor: offer.is_default ? '#fbfcfe' : '#ffffff',
                    border: offer.is_default ? '1.5px solid #bae6fd' : '1px solid #e2e8f0',
                    borderRadius: '10px',
                  }}
                  data-testid={`offer-card-${offer.id}`}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 600, color: '#0f172a', fontSize: '14.5px' }}>
                        {offer.name}
                      </span>
                      {offer.is_default && (
                        <span
                          style={{
                            backgroundColor: '#e0f2fe',
                            color: '#0284c7',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            textTransform: 'uppercase',
                          }}
                        >
                          Padrão
                        </span>
                      )}
                      {offer.pricing_type === 'recurring' && (
                        <span
                          style={{
                            backgroundColor: '#ecfdf5',
                            color: '#065f46',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                          }}
                        >
                          Recorrente ({offer.billing_cycle === 'annual' ? 'Anual' : offer.billing_cycle === 'semiannual' ? 'Semestral' : offer.billing_cycle === 'quarterly' ? 'Trimestral' : 'Mensal'})
                        </span>
                      )}
                    </div>

                    <div className="product-slug-badge" style={{ marginTop: '6px' }}>
                      <span>/pay/{offer.slug}</span>
                      <button
                        type="button"
                        onClick={() => onCopyLink(offer.slug)}
                        className={`copy-slug-btn ${copiedSlug === offer.slug ? 'copied' : ''}`}
                        title="Copiar link de checkout desta oferta"
                        data-testid={`copy-offer-link-${offer.id}`}
                      >
                        {copiedSlug === offer.slug ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedSlug === offer.slug ? 'Copiado!' : 'Copiar'}</span>
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '15px' }}>
                        {formatBRL(offer.price_brl)}
                      </div>
                      {offer.price_usd && (
                        <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                          $ {offer.price_usd.toFixed(2)} USD
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {!offer.is_default && (
                        <button
                          type="button"
                          onClick={() => onUpdateOffer(product.id, offer.id, { is_default: true })}
                          className="secondary-action-btn"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                          title="Tornar esta a oferta padrão do produto"
                          data-testid={`make-default-offer-${offer.id}`}
                        >
                          <Star size={13} />
                          <span>Definir Padrão</span>
                        </button>
                      )}

                      {offers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setOfferToDelete(offer)}
                          className="action-delete-btn"
                          title="Excluir esta oferta"
                          data-testid={`delete-offer-${offer.id}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
            <button
              type="button"
              className="secondary-action-btn"
              onClick={onClose}
              data-testid="footer-close-offers-btn"
            >
              <span>Concluir</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal / Popup de Criação de Nova Oferta */}
      <CreateOfferModal
        isOpen={isCreateOfferOpen}
        product={product}
        loading={loading}
        onClose={() => setIsCreateOfferOpen(false)}
        onCreateOffer={onCreateOffer}
      />

      {/* Modal de Confirmação de Deleção de Oferta (Padrão Centralizado com Backdrop) */}
      <ConfirmDeleteOfferModal
        isOpen={Boolean(offerToDelete)}
        offer={offerToDelete}
        productName={product?.name}
        loading={loading}
        onConfirm={handleConfirmDelete}
        onCancel={() => setOfferToDelete(null)}
      />
    </>
  );
}
