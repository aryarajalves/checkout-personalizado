import React from 'react';
import { ExternalLink } from 'lucide-react';

const GATEWAY_PORTAL_URLS = {
  pagarme: {
    sandbox: 'https://dash.pagar.me/',
    production: 'https://dash.pagar.me/',
  },
  nowpayments: {
    sandbox: 'https://account-sandbox.nowpayments.io/',
    production: 'https://account.nowpayments.io/',
  },
  asaas: {
    sandbox: 'https://sandbox.asaas.com/',
    production: 'https://www.asaas.com/',
  },
};

export default function GatewayEnvSelector({
  gatewayName,
  environment,
  onChangeEnv,
  groupClassName = 'env-toggle-group',
}) {
  const portalMap = GATEWAY_PORTAL_URLS[gatewayName] || {};
  const portalUrl = portalMap[environment] || portalMap.production || '#';

  return (
    <div
      className="gateway-env-selector"
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span className="env-label">Ambiente:</span>
        <div className={groupClassName}>
          <button
            type="button"
            className={`env-btn ${environment === 'sandbox' ? 'active' : ''}`}
            onClick={() => onChangeEnv('sandbox')}
            data-testid={`env-${gatewayName}-sandbox`}
          >
            Sandbox (Testes)
          </button>
          <button
            type="button"
            className={`env-btn ${environment === 'production' ? 'active' : ''}`}
            onClick={() => onChangeEnv('production')}
            data-testid={`env-${gatewayName}-production`}
          >
            Produção
          </button>
        </div>
      </div>

      <a
        href={portalUrl}
        target="_blank"
        rel="noopener noreferrer"
        data-testid={`link-portal-${gatewayName}`}
        title={`Abrir painel ${environment === 'sandbox' ? 'Sandbox' : 'Produção'}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '12px',
          fontWeight: 600,
          color: '#0284c7',
          backgroundColor: '#f0f9ff',
          border: '1px solid #bae6fd',
          padding: '4px 10px',
          borderRadius: '8px',
          textDecoration: 'none',
        }}
      >
        <span>Acessar Painel</span>
        <ExternalLink size={12} />
      </a>
    </div>
  );
}
