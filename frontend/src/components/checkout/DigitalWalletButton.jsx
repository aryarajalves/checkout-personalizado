import React, { useState, useEffect } from 'react';
import { ShieldCheck, Smartphone, Loader2 } from 'lucide-react';

export default function DigitalWalletButton({
  product,
  totalPriceBrl = 0,
  onPayWithWallet,
  submitting = false,
  disabled = false,
  defaultWallet = null,
}) {
  const [selectedWallet, setSelectedWallet] = useState(defaultWallet || 'apple_pay');

  useEffect(() => {
    if (defaultWallet) {
      setSelectedWallet(defaultWallet);
      return;
    }
    try {
      const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
      const isApple = /iPhone|iPad|iPod|Macintosh/i.test(ua) && !/Android/i.test(ua);
      const isAndroid = /Android/i.test(ua);

      if (isApple) {
        setSelectedWallet('apple_pay');
      } else if (isAndroid) {
        setSelectedWallet('google_pay');
      } else {
        setSelectedWallet('apple_pay');
      }
    } catch {
      setSelectedWallet('apple_pay');
    }
  }, [defaultWallet]);

  if (product && product.enable_digital_wallets === false) {
    return null;
  }

  const handleWalletSubmit = (walletType) => {
    if (disabled || submitting) return;
    const simulatedToken = `tok_wallet_${walletType}_${Date.now()}`;
    if (onPayWithWallet) {
      onPayWithWallet(walletType, simulatedToken);
    }
  };

  const isApple = selectedWallet === 'apple_pay';

  return (
    <div
      className="digital-wallet-express-container"
      data-testid="digital-wallet-container"
      style={{
        margin: '16px 0 24px 0',
        padding: '16px 18px',
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.04)',
        color: '#0f172a',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '28px', height: '28px', borderRadius: '50%',
            backgroundColor: '#ecfdf5', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid #a7f3d0'
          }}>
            <Smartphone size={15} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
              Checkout Express Mobile
            </h4>
            <p style={{ margin: 0, fontSize: '11.5px', color: '#64748b' }}>
              Finalize em 1 toque com biometria ou Face ID
            </p>
          </div>
        </div>

        {/* Mini tabs de alternância entre Apple Pay e Google Pay */}
        <div style={{ display: 'flex', gap: '3px', backgroundColor: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <button
            type="button"
            data-testid="switch-wallet-apple"
            onClick={() => setSelectedWallet('apple_pay')}
            style={{
              background: selectedWallet === 'apple_pay' ? '#ffffff' : 'transparent',
              border: selectedWallet === 'apple_pay' ? '1px solid #cbd5e1' : '1px solid transparent',
              borderRadius: '6px',
              padding: '4px 9px',
              color: selectedWallet === 'apple_pay' ? '#0f172a' : '#64748b',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: selectedWallet === 'apple_pay' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
             Pay
          </button>
          <button
            type="button"
            data-testid="switch-wallet-google"
            onClick={() => setSelectedWallet('google_pay')}
            style={{
              background: selectedWallet === 'google_pay' ? '#ffffff' : 'transparent',
              border: selectedWallet === 'google_pay' ? '1px solid #cbd5e1' : '1px solid transparent',
              borderRadius: '6px',
              padding: '4px 9px',
              color: selectedWallet === 'google_pay' ? '#0f172a' : '#64748b',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: selectedWallet === 'google_pay' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            GPay
          </button>
        </div>
      </div>

      {/* Botão de Pagamento Oficial em 1 Toque */}
      {isApple ? (
        <button
          type="button"
          data-testid="apple-pay-button"
          disabled={disabled || submitting}
          onClick={() => handleWalletSubmit('apple_pay')}
          style={{
            width: '100%',
            height: '46px',
            backgroundColor: '#0f172a',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontSize: '15.5px',
            fontWeight: 700,
            cursor: disabled || submitting ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.2)',
            transition: 'transform 0.15s ease, filter 0.15s ease',
            opacity: disabled || submitting ? 0.7 : 1,
          }}
        >
          {submitting ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              <span>Autenticando Apple Pay...</span>
            </>
          ) : (
            <>
              <span style={{ fontSize: '19px', lineHeight: 1 }}></span>
              <span style={{ letterSpacing: '0.5px' }}>Pay</span>
              <span style={{ fontSize: '13px', opacity: 0.85, marginLeft: '6px', fontWeight: 500 }}>
                (Pagar R$ {totalPriceBrl.toFixed(2)})
              </span>
            </>
          )}
        </button>
      ) : (
        <button
          type="button"
          data-testid="google-pay-button"
          disabled={disabled || submitting}
          onClick={() => handleWalletSubmit('google_pay')}
          style={{
            width: '100%',
            height: '46px',
            backgroundColor: '#ffffff',
            color: '#3c4043',
            border: '1px solid #dadce0',
            borderRadius: '10px',
            fontSize: '15.5px',
            fontWeight: 700,
            cursor: disabled || submitting ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            boxShadow: '0 1px 4px rgba(60, 64, 67, 0.12)',
            transition: 'transform 0.15s ease, filter 0.15s ease',
            opacity: disabled || submitting ? 0.7 : 1,
          }}
        >
          {submitting ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              <span>Autenticando Google Pay...</span>
            </>
          ) : (
            <>
              <span style={{ color: '#4285f4', fontWeight: 700, fontSize: '18px' }}>G</span>
              <span style={{ color: '#ea4335', fontWeight: 700, fontSize: '18px' }}>o</span>
              <span style={{ color: '#fbbc05', fontWeight: 700, fontSize: '18px' }}>o</span>
              <span style={{ color: '#4285f4', fontWeight: 700, fontSize: '18px' }}>g</span>
              <span style={{ color: '#34a853', fontWeight: 700, fontSize: '18px' }}>l</span>
              <span style={{ color: '#ea4335', fontWeight: 700, fontSize: '18px' }}>e</span>
              <span style={{ marginLeft: '4px', letterSpacing: '0.5px', color: '#3c4043' }}>Pay</span>
              <span style={{ fontSize: '13px', color: '#5f6368', marginLeft: '6px', fontWeight: 500 }}>
                (Pagar R$ {totalPriceBrl.toFixed(2)})
              </span>
            </>
          )}
        </button>
      )}

      {/* Rodapé de Segurança e Autenticação */}
      <div style={{
        marginTop: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px',
        fontSize: '11.5px',
        color: '#64748b'
      }}>
        <ShieldCheck size={14} color="#10b981" />
        <span>Cartão criptografado pelo token da carteira • Sem necessidade de digitar dados</span>
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        margin: '16px 0 4px 0',
        gap: '12px'
      }}>
        <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
        <span style={{ fontSize: '10.5px', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>
          ou preencha os dados abaixo
        </span>
        <div style={{ flex: 1, height: '1px', backgroundColor: '#e2e8f0' }} />
      </div>
    </div>
  );
}
