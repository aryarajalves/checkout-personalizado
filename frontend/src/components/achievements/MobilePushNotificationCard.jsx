import React, { useState, useEffect } from 'react';
import { Smartphone, Bell, CheckCircle2, AlertCircle, Sparkles, HelpCircle } from 'lucide-react';
import {
  getNotificationPermission,
  requestNotificationPermission,
  testSimulatedNotification,
  isNotificationSupported,
} from '../../services/pushNotificationService';
import { soundEffects } from '../../services/soundEffects';
import { useToast } from '../../context/ToastContext';

export default function MobilePushNotificationCard() {
  const [permission, setPermission] = useState('default');
  const [testing, setTesting] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    setPermission(getNotificationPermission());
  }, []);

  const handleRequestPermission = async () => {
    const res = await requestNotificationPermission();
    setPermission(res);
    if (res === 'granted') {
      addToast('Notificações no celular ativadas com sucesso! 🎉', 'success');
      // Toca o som para confirmar ativação
      soundEffects.playSoundByCode('chaching');
    } else if (res === 'denied') {
      addToast('Permissão de notificações recusada no navegador.', 'error');
    }
  };

  const handleTestNotification = async () => {
    if (!isNotificationSupported()) {
      addToast('Notificações push não suportadas neste navegador.', 'error');
      return;
    }

    setTesting(true);
    soundEffects.playSoundByCode('chaching');
    const sent = await testSimulatedNotification();
    setTesting(false);

    if (sent) {
      addToast('Notificação de teste enviada! Verifique a tela do seu aparelho.', 'success');
    } else {
      addToast('Permissão pendente: clique em "Ativar Notificações no Celular" primeiro.', 'info');
    }
  };

  const isGranted = permission === 'granted';
  const isDenied = permission === 'denied';

  return (
    <div
      className="sound-panel-card"
      style={{
        marginTop: '24px',
        border: '1px solid #bae6fd',
        background: 'linear-gradient(180deg, #f0f9ff 0%, #ffffff 100%)',
      }}
      data-testid="mobile-push-notification-card"
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ maxWidth: '580px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <Smartphone size={20} color="#0284c7" />
            <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>
              App Web no Celular &amp; Notificações Push (Estilo Hotmart)
            </h4>
          </div>
          <p style={{ margin: 0, fontSize: '13.5px', color: '#475569', lineHeight: 1.5 }}>
            Instale o AuraPay como aplicativo na tela de início do seu smartphone para receber notificações sonoras e alertas instantâneos na barra de avisos a cada venda aprovada.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 700,
              backgroundColor: isGranted ? '#dcfce7' : isDenied ? '#fee2e2' : '#fef3c7',
              color: isGranted ? '#166534' : isDenied ? '#991b1b' : '#92400e',
              border: `1px solid ${isGranted ? '#86efac' : isDenied ? '#fca5a5' : '#fde68a'}`,
            }}
            data-testid="push-status-badge"
          >
            {isGranted ? (
              <>
                <CheckCircle2 size={14} /> Notificações Ativadas
              </>
            ) : isDenied ? (
              <>
                <AlertCircle size={14} /> Bloqueado no Navegador
              </>
            ) : (
              <>
                <Bell size={14} /> Notificações Pendentes
              </>
            )}
          </span>

          {!isGranted && (
            <button
              type="button"
              className="sound-save-btn"
              style={{
                background: '#0284c7',
                padding: '8px 16px',
                fontSize: '13px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
              onClick={handleRequestPermission}
              data-testid="request-push-permission-btn"
            >
              <Bell size={15} /> Ativar Notificações no Celular
            </button>
          )}

          <button
            type="button"
            className="sound-test-btn"
            style={{ padding: '8px 14px', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            onClick={handleTestNotification}
            disabled={testing}
            data-testid="test-mobile-push-btn"
          >
            <Sparkles size={15} color="#0284c7" /> Testar Notificação no Celular
          </button>

          <button
            type="button"
            className="sound-test-btn"
            style={{ padding: '8px 12px', fontSize: '13px', color: '#475569' }}
            onClick={() => setShowGuide((prev) => !prev)}
            title="Como instalar no celular"
            data-testid="toggle-install-guide-btn"
          >
            <HelpCircle size={15} /> Como Instalar
          </button>
        </div>
      </div>

      {showGuide && (
        <div
          style={{
            marginTop: '16px',
            padding: '14px 18px',
            background: '#ffffff',
            borderRadius: '10px',
            border: '1px solid #e0f2fe',
            fontSize: '13px',
            color: '#334155',
            lineHeight: 1.6,
          }}
          data-testid="pwa-install-guide"
        >
          <div style={{ fontWeight: 700, marginBottom: '6px', color: '#0369a1' }}>
            📲 Passo a passo para instalar na tela do celular:
          </div>
          <ul style={{ margin: 0, paddingLeft: '20px' }}>
            <li style={{ marginBottom: '4px' }}>
              <strong>No iPhone / iPad (iOS):</strong> Abra este painel no <em>Safari</em>, toque no botão de <strong>Compartilhar</strong> (quadrado com seta para cima) na barra inferior e selecione <strong>"Adicionar à Tela de Início"</strong>.
            </li>
            <li>
              <strong>No Android (Google Chrome):</strong> Abra no <em>Chrome</em>, toque nos <strong>três pontinhos ⋮</strong> no canto superior e selecione <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
