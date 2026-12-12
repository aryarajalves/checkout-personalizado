import React, { useState } from 'react';
import { Copy, Check, Link2, ExternalLink } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export default function GatewayWebhookBox({ gatewayName, path, label, tip }) {
  const [copied, setCopied] = useState(false);
  const { addToast } = useToast();

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://seusite.com';
  const isLocal = origin.includes('localhost') || origin.includes('127.0.0.1');

  // URL exata para o gateway
  const webhookUrl = `${origin}${path}`;
  const displayPlaceholder = isLocal ? `https://SEU_DOMINIO${path}` : webhookUrl;

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(webhookUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = webhookUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      addToast(`URL do Webhook (${label}) copiada com sucesso!`, 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      addToast('Não foi possível copiar automaticamente.', 'error');
    }
  };

  return (
    <div className="gateway-webhook-box" data-testid={`webhook-box-${gatewayName}`}>
      <div className="gateway-webhook-header">
        <div className="gateway-webhook-title">
          <Link2 size={14} className="webhook-link-icon" />
          <span>{label}</span>
        </div>
        <button
          type="button"
          className={`webhook-copy-btn ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
          title="Copiar URL do Webhook"
          data-testid={`copy-webhook-${gatewayName}-btn`}
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copiado!' : 'Copiar URL'}</span>
        </button>
      </div>

      <div className="gateway-webhook-input-wrapper">
        <code className="gateway-webhook-code" title={webhookUrl}>
          {webhookUrl}
        </code>
      </div>

      {tip && (
        <p className="gateway-webhook-tip">
          💡 {tip}
        </p>
      )}

      {isLocal && (
        <span className="gateway-webhook-local-note">
          ⚠️ <strong>Ambiente Local (Localhost):</strong> O gateway precisa de uma URL pública na nuvem. Para testes locais, substitua pelo seu túnel ngrok (ex: <code>https://xxxx.ngrok-free.app{path}</code>).
        </span>
      )}
    </div>
  );
}
