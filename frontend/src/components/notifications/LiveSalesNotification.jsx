import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ShoppingBag, CheckCircle, X, Sparkles, CreditCard, QrCode, Bitcoin } from 'lucide-react';
import { fetchRecentPaidSalesApi } from '../sales/salesApi';
import { soundEffects } from '../../services/soundEffects';
import { showSalesNotification } from '../../services/pushNotificationService';
import './LiveSalesNotification.css';

export default function LiveSalesNotification() {
  const [activeAlerts, setActiveAlerts] = useState([]);
  const cursorRef = useRef(null);
  const isPollingRef = useRef(false);

  const removeAlert = useCallback((id) => {
    setActiveAlerts((prev) => prev.filter((item) => item.alertId !== id));
  }, []);


  const handleNewSale = useCallback((sale) => {
    // 1. Toca o som de venda do produto ou padrão AuraPay
    try {
      if (sale.sales_sound === 'custom' && sale.sales_sound_url) {
        soundEffects.playCustomSound(sale.sales_sound_url);
      } else {
        soundEffects.playSoundByCode(sale.sales_sound || 'chaching');
      }
    } catch (err) {
      console.warn('Erro ao reproduzir som de venda:', err);
    }

    // 2. Dispara notificação push nativa no celular (estilo Hotmart com vibração)
    showSalesNotification(sale);

    // 3. Emite evento global para que telas abertas (Conquistas, Relatório) possam sincronizar
    try {
      window.dispatchEvent(new CustomEvent('aurapay:sale_received', { detail: sale }));
    } catch {
      // Ignora erro de dispatch
    }

    // 4. Adiciona card visual animado na tela
    const alertId = `sale-${sale.id}-${Date.now()}`;
    const newAlert = { ...sale, alertId };

    setActiveAlerts((prev) => [newAlert, ...prev.slice(0, 2)]);

    // Auto-remover após 7 segundos
    setTimeout(() => {
      removeAlert(alertId);
    }, 7000);
  }, [removeAlert]);

  const pollSales = useCallback(async () => {
    if (isPollingRef.current) return;
    const token = localStorage.getItem('auth_token');
    if (!token) return;

    try {
      isPollingRef.current = true;
      const res = await fetchRecentPaidSalesApi(cursorRef.current, 10);

      if (cursorRef.current === null) {
        // Inicialização do cursor: apenas memoriza o max_id sem alertar vendas passadas
        cursorRef.current = res.max_id || 0;
      } else if (res.sales && res.sales.length > 0) {
        cursorRef.current = res.max_id;
        // Processa cada nova venda recebida
        res.sales.forEach((sale) => {
          handleNewSale(sale);
        });
      }
    } catch (err) {
      // Falha silenciosa de polling para não poluir logs se internet oscilar
    } finally {
      isPollingRef.current = false;
    }
  }, [handleNewSale]);

  useEffect(() => {
    // Primeira chamada imediata
    pollSales();

    // Polling a cada 8 segundos
    const interval = setInterval(() => {
      pollSales();
    }, 8000);

    return () => clearInterval(interval);
  }, [pollSales]);

  if (activeAlerts.length === 0) {
    return null;
  }

  const getMethodIcon = (method) => {
    switch (method) {
      case 'pix':
        return <QrCode size={14} className="method-icon-pix" />;
      case 'crypto':
        return <Bitcoin size={14} className="method-icon-crypto" />;
      default:
        return <CreditCard size={14} className="method-icon-card" />;
    }
  };

  const getMethodLabel = (method) => {
    switch (method) {
      case 'pix':
        return 'Pix';
      case 'crypto':
        return 'Cripto';
      case 'hybrid_pix_card':
        return 'Pix + Cartão';
      case 'hybrid_two_cards':
        return '2 Cartões';
      default:
        return 'Cartão';
    }
  };

  return (
    <div className="live-sales-container" data-testid="live-sales-container" aria-live="assertive">
      {activeAlerts.map((sale) => {
        const formattedAmount = Number(sale.amount_brl || 0).toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        });

        return (
          <div
            key={sale.alertId}
            className="live-sale-card"
            data-testid="live-sale-card"
          >
            <div className="live-sale-glow-border" />
            <div className="live-sale-header">
              <div className="live-sale-badge">
                <span className="live-sale-pulse" />
                <Sparkles size={12} className="live-sale-sparkle" />
                <span>VENDA APROVADA!</span>
              </div>
              <button
                type="button"
                className="live-sale-close-btn"
                onClick={() => removeAlert(sale.alertId)}
                aria-label="Fechar notificação"
                data-testid="close-live-sale-btn"
              >
                <X size={14} />
              </button>
            </div>

            <div className="live-sale-body">
              <div className="live-sale-amount-row">
                <span className="live-sale-amount">{formattedAmount}</span>
                <span className="live-sale-method-tag">
                  {getMethodIcon(sale.payment_method)}
                  <span>{getMethodLabel(sale.payment_method)}</span>
                </span>
              </div>

              <div className="live-sale-product-row">
                <ShoppingBag size={14} className="live-sale-prod-icon" />
                <span className="live-sale-product-name" title={sale.product_name}>
                  {sale.product_name}
                </span>
              </div>

              <div className="live-sale-buyer-row">
                <CheckCircle size={13} className="live-sale-buyer-icon" />
                <span className="live-sale-buyer-name">
                  Cliente: <strong>{sale.customer_name || 'Comprador'}</strong>
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
