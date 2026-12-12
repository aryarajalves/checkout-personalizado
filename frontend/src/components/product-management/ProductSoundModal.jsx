import React, { useState, useEffect } from 'react';
import { Volume2, X, Music, Check, Play, AlertCircle } from 'lucide-react';
import MediaUploadInput from '../common/MediaUploadInput';
import { soundEffects } from '../../services/soundEffects';
import { updateProductApi } from './productApi';
import { useToast } from '../../context/ToastContext';

export default function ProductSoundModal({
  isOpen,
  product,
  onClose,
  onSoundUpdated,
}) {
  const [salesSound, setSalesSound] = useState('default');
  const [salesSoundUrl, setSalesSoundUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    if (product) {
      setSalesSound(product.sales_sound || 'default');
      setSalesSoundUrl(product.sales_sound_url || '');
    }
  }, [product, isOpen]);

  if (!isOpen || !product) return null;

  const handleTestSound = () => {
    if (salesSound === 'custom') {
      if (!salesSoundUrl) {
        addToast('Faça o upload do áudio antes de testar.', 'error');
        return;
      }
      soundEffects.playCustomSound(salesSoundUrl);
    } else if (salesSound === 'default') {
      soundEffects.playChaching();
    } else {
      soundEffects.playSoundByCode(salesSound);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (salesSound === 'custom' && !salesSoundUrl) {
      addToast('Por favor, faça o upload de um arquivo de áudio ou cole uma URL.', 'error');
      return;
    }

    try {
      setSaving(true);
      const updated = await updateProductApi(product.id, {
        sales_sound: salesSound,
        sales_sound_url: salesSound === 'custom' ? salesSoundUrl : null,
      });

      addToast(`Som de venda do produto "${product.name}" atualizado com sucesso!`, 'success');
      if (onSoundUpdated) {
        onSoundUpdated(updated);
      }
      onClose();
    } catch (err) {
      console.error('Erro ao salvar som do produto:', err);
      addToast(err.message || 'Falha ao salvar som do produto.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="celebration-backdrop"
      data-testid="product-sound-modal-backdrop"
    >
      <div
        className="celebration-modal"
        style={{
          maxWidth: '520px',
          textAlign: 'left',
          background: '#ffffff',
          border: '1.5px solid #e2e8f0',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.25)',
        }}
        data-testid="product-sound-modal"
        role="dialog"
        aria-modal="true"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: '#f3e8ff',
                color: '#7e22ce',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Music size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
                Som de Venda do Produto
              </h3>
              <p style={{ margin: 0, fontSize: '12.5px', color: '#64748b' }}>
                {product.name} (R$ {Number(product.price_brl || 0).toFixed(2)})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="celebration-close-btn"
            style={{ padding: '6px', borderRadius: '50%', border: 'none', background: '#f1f5f9' }}
            data-testid="close-sound-modal-btn"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label
              htmlFor="product-sound-select"
              style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1e293b', marginBottom: '6px' }}
            >
              Escolha a Música ou Efeito Sonoro
            </label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <select
                id="product-sound-select"
                className="sound-select-input"
                style={{ flex: 1 }}
                value={salesSound}
                onChange={(e) => setSalesSound(e.target.value)}
                data-testid="product-sound-select"
              >
                <option value="default">Padrão do Sistema (Herda das preferências gerais)</option>
                <option value="chaching">Cha-Ching Clássico (Caixa Registradora)</option>
                <option value="coins">Moedas do Mario (Coins Bling)</option>
                <option value="bell">Sino de Wall Street (Metal Ring)</option>
                <option value="level_up">Level Up (Arpeggio Ascendente)</option>
                <option value="fanfare">Fanfarra Épica de Vitória</option>
                <option value="custom">🎵 Áudio Personalizado (Upload de MP3)</option>
              </select>

              <button
                type="button"
                onClick={handleTestSound}
                className="sound-test-btn"
                data-testid="test-product-sound-btn"
                title="Ouvir som selecionado"
              >
                <Play size={15} /> Testar
              </button>
            </div>
          </div>

          {salesSound === 'custom' && (
            <div
              style={{
                background: '#f8fafc',
                border: '1.5px dashed #cbd5e1',
                borderRadius: '12px',
                padding: '16px',
              }}
              data-testid="custom-audio-upload-section"
            >
              <MediaUploadInput
                label="Upload de Música / Áudio de Notificação"
                value={salesSoundUrl}
                onChange={(url) => setSalesSoundUrl(url)}
                mediaType="audio"
                placeholder="Selecione um arquivo .mp3, .wav ou cole a URL..."
                helperText="Formatos suportados: MP3, WAV, OGG, M4A ou AAC (Máx. 50MB)"
                testId="product-sound-upload-input"
              />
            </div>
          )}

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px',
              marginTop: '10px',
              paddingTop: '16px',
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <button
              type="button"
              className="celebration-close-btn"
              onClick={onClose}
              disabled={saving}
              data-testid="cancel-sound-modal-btn"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="sound-save-btn"
              disabled={saving}
              data-testid="save-product-sound-btn"
            >
              {saving ? 'Salvando...' : 'Salvar Som'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
