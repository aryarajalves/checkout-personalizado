import React, { useState, useEffect, useCallback } from 'react';
import {
  Trophy,
  Award,
  Sparkles,
  Volume2,
  Lock,
  Unlock,
  Target,
  Zap,
  ShieldCheck,
  Rocket,
  QrCode,
  Flame,
  CheckCircle2,
  Music,
  Play,
} from 'lucide-react';
import {
  fetchAchievementsSummaryApi,
  updateSoundSettingsApi,
} from './achievementApi';
import { fetchProductsApi } from '../product-management/productApi';
import ProductSoundModal from '../product-management/ProductSoundModal';
import AchievementCelebrationModal from './AchievementCelebrationModal';
import MobilePushNotificationCard from './MobilePushNotificationCard';
import { soundEffects } from '../../services/soundEffects';
import { useToast } from '../../context/ToastContext';
import '../../styles/achievements.css';

export default function AchievementsTab() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [products, setProducts] = useState([]);
  const [selectedAchievement, setSelectedAchievement] = useState(null);
  const [selectedProductForSound, setSelectedProductForSound] = useState(null);
  const [isSoundModalOpen, setIsSoundModalOpen] = useState(false);

  // Formulário de configurações de som
  const [soundDefault, setSoundDefault] = useState('chaching');
  const [dailyTarget, setDailyTarget] = useState(5000);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const { addToast } = useToast();

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [res, prodsRes] = await Promise.all([
        fetchAchievementsSummaryApi(),
        fetchProductsApi().catch(() => []),
      ]);
      setData(res);
      setProducts(Array.isArray(prodsRes) ? prodsRes : []);
      if (res?.sound_settings) {
        setSoundDefault(res.sound_settings.sales_sound_default || 'chaching');
        setDailyTarget(res.sound_settings.daily_sales_target || 5000);
        setSoundEnabled(res.sound_settings.enable_sound ?? true);
      }
    } catch (err) {
      console.error('Erro ao carregar conquistas AuraPay:', err);
      addToast('Não foi possível carregar as conquistas.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTestSound = (code) => {
    soundEffects.playSoundByCode(code || soundDefault);
  };

  const handleSaveSoundSettings = async (e) => {
    e?.preventDefault();
    try {
      setSavingSettings(true);
      await updateSoundSettingsApi({
        sales_sound_default: soundDefault,
        daily_sales_target: Number(dailyTarget),
        enable_sound: soundEnabled,
      });
      addToast('Preferências de som e meta salvas com sucesso!', 'success');
      loadData();
    } catch (err) {
      console.error('Erro ao salvar preferências de som:', err);
      addToast('Erro ao atualizar configurações.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handlePlayProductSound = (prod) => {
    if (!prod) return;
    if (prod.sales_sound === 'custom' && prod.sales_sound_url) {
      soundEffects.playCustomSound(prod.sales_sound_url);
    } else if (prod.sales_sound && prod.sales_sound !== 'default') {
      soundEffects.playSoundByCode(prod.sales_sound);
    } else {
      soundEffects.playSoundByCode(soundDefault || 'chaching');
    }
  };

  const getProductSoundBadge = (prod) => {
    switch (prod.sales_sound) {
      case 'custom':
        return { label: 'Música MP3 Customizada', color: '#7c3aed', bg: '#f3e8ff' };
      case 'coins':
        return { label: 'Moedas Mario', color: '#d97706', bg: '#fef3c7' };
      case 'bell':
        return { label: 'Sino Wall Street', color: '#0284c7', bg: '#e0f2fe' };
      case 'level_up':
        return { label: 'Level Up', color: '#059669', bg: '#d1fae5' };
      case 'fanfare':
        return { label: 'Fanfarra Épica', color: '#e11d48', bg: '#ffe4e6' };
      case 'chaching':
        return { label: 'Cha-Ching Clássico', color: '#16a34a', bg: '#dcfce7' };
      default:
        return { label: 'Padrão da Plataforma', color: '#475569', bg: '#f1f5f9' };
    }
  };

  const getPlaqueIcon = (tier) => {
    switch (tier) {
      case 'bronze': return <Trophy className="icon-bronze" size={26} />;
      case 'silver': return <Trophy className="icon-silver" size={26} />;
      case 'gold': return <Trophy className="icon-gold" size={26} />;
      case 'diamond': return <Sparkles className="icon-diamond" size={26} />;
      case 'crown': return <Flame className="icon-crown" size={26} />;
      default: return <Award className="icon-special" size={26} />;
    }
  };

  const getSpecialIcon = (iconCode) => {
    switch (iconCode) {
      case 'pix': return <QrCode size={20} color="#34d399" />;
      case 'lightning': return <Zap size={20} color="#facc15" />;
      case 'shield': return <ShieldCheck size={20} color="#38bdf8" />;
      case 'rocket': return <Rocket size={20} color="#f43f5e" />;
      default: return <Award size={20} color="#a855f7" />;
    }
  };

  if (loading) {
    return (
      <div className="achievements-container" style={{ padding: '40px', textAlign: 'center', color: '#94a3b8' }}>
        <p>Carregando conquistas e metas AuraPay...</p>
      </div>
    );
  }

  const nextTier = data?.next_tier_progress;
  const daily = data?.daily_metrics;

  return (
    <div className="achievements-container" data-testid="achievements-tab-view">
      {/* Hero Banner Nível Atual e Progresso */}
      <div className="achievements-hero-card" data-testid="achievements-hero">
        <div className="hero-glow-accent" />
        <div className="hero-content">
          <div className="hero-top-row">
            <div className="hero-title-group">
              <span className="hero-badge-tag">
                <Sparkles size={13} /> Sistema de Conquistas AuraPay
              </span>
              <h2>
                {nextTier?.current_tier_title || 'Iniciante AuraPay'}
              </h2>
            </div>
            <div className="hero-revenue-box">
              <div className="hero-revenue-label">Faturamento Bruto Total</div>
              <div className="hero-revenue-val" data-testid="gross-revenue-display">
                R$ {data?.total_gross_revenue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="hero-progress-box">
            <div className="progress-header">
              <span className="progress-tier-name">
                Rumo a: <strong>{nextTier?.next_tier_title || 'Nível Máximo Conquistado!'}</strong>
              </span>
              <span className="progress-remaining-text">
                {nextTier?.remaining_revenue > 0
                  ? `Faltam R$ ${nextTier?.remaining_revenue?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${nextTier?.progress_percent}%)`
                  : '100% Concluído'}
              </span>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ width: `${nextTier?.progress_percent || 0}%` }}
                data-testid="progress-bar-fill"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Seção 1: Placas de Reconhecimento */}
      <section>
        <div className="section-heading">
          <div>
            <h3><Trophy size={22} color="#d97706" /> Placas de Faturamento Acumulado</h3>
            <p>Marcos desbloqueados conforme suas vendas brutas escalam no checkout.</p>
          </div>
        </div>

        <div className="plaques-grid" data-testid="plaques-grid">
          {data?.revenue_achievements?.map((ach) => {
            const isUnlocked = ach.unlocked;
            return (
              <div
                key={ach.id}
                className={`plaque-card tier-${ach.tier} ${isUnlocked ? 'unlocked' : 'locked'}`}
                onClick={() => setSelectedAchievement(ach)}
                data-testid={`plaque-card-${ach.code}`}
              >
                <div className={`plaque-icon-box icon-${ach.tier}`}>
                  {getPlaqueIcon(ach.tier)}
                </div>
                <div className="plaque-title">{ach.title}</div>
                <div className="plaque-desc">{ach.description}</div>
                <div className={`plaque-status-badge ${isUnlocked ? 'badge-unlocked' : 'badge-locked'}`}>
                  {isUnlocked ? (
                    <>
                      <CheckCircle2 size={12} /> Desbloqueada
                    </>
                  ) : (
                    <>
                      <Lock size={12} /> {ach.progress_percent}%
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Seção 2: Conquistas Especiais */}
      <section>
        <div className="section-heading">
          <div>
            <h3><Award size={22} color="#0284c7" /> Conquistas Especiais & Marcos Operacionais</h3>
            <p>Proezas de conversão, order bumps e velocidade de recuperação.</p>
          </div>
        </div>

        <div className="specials-grid" data-testid="specials-grid">
          {data?.special_achievements?.map((ach) => {
            const isUnlocked = ach.unlocked;
            return (
              <div
                key={ach.id}
                className={`special-card ${isUnlocked ? 'unlocked' : 'locked'}`}
                onClick={() => setSelectedAchievement(ach)}
                style={{ cursor: 'pointer' }}
                data-testid={`special-card-${ach.code}`}
              >
                <div className="special-icon">
                  {getSpecialIcon(ach.icon)}
                </div>
                <div className="special-info">
                  <div className="special-title">{ach.title}</div>
                  <div className="special-desc">{ach.description}</div>
                  <span className={`plaque-status-badge ${isUnlocked ? 'badge-unlocked' : 'badge-locked'}`}>
                    {isUnlocked ? (
                      <>
                        <CheckCircle2 size={12} /> Desbloqueada
                      </>
                    ) : (
                      <>
                        <Lock size={12} /> {ach.progress_percent}%
                      </>
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Seção 3: Metas do Dia & Trilha Sonora */}
      <section>
        <div className="section-heading">
          <div>
            <h3><Volume2 size={22} color="#7c3aed" /> Metas Diárias & Sons de Vendas AuraPay</h3>
            <p>Escolha o som de comemoração das vendas e configure sua meta de hoje.</p>
          </div>
        </div>

        <div className="sound-panel-card" data-testid="sound-settings-panel">
          <form onSubmit={handleSaveSoundSettings} className="sound-grid">
            <div className="sound-control-group">
              <label htmlFor="sound-select">Som Padrão de Venda</label>
              <div className="sound-select-row">
                <select
                  id="sound-select"
                  className="sound-select-input"
                  value={soundDefault}
                  onChange={(e) => setSoundDefault(e.target.value)}
                  data-testid="sound-select"
                >
                  <option value="chaching">Cha-Ching Clássico (Caixa Registradora)</option>
                  <option value="coins">Moedas do Mario (Coins Bling)</option>
                  <option value="bell">Sino de Wall Street (Metal Ring)</option>
                  <option value="level_up">Level Up (Arpeggio Ascendente)</option>
                  <option value="fanfare">Fanfarra Épica de Vitória</option>
                </select>
                <button
                  type="button"
                  className="sound-test-btn"
                  onClick={() => handleTestSound(soundDefault)}
                  data-testid="test-sound-btn"
                  title="Ouvir prévia do som"
                >
                  <Volume2 size={16} /> Testar
                </button>
              </div>
            </div>

            <div className="sound-control-group">
              <label htmlFor="daily-target-input">Meta Diária de Vendas (R$)</label>
              <input
                id="daily-target-input"
                type="number"
                min="0"
                step="100"
                className="sound-select-input"
                value={dailyTarget}
                onChange={(e) => setDailyTarget(e.target.value)}
                data-testid="daily-target-input"
              />
            </div>

            <div className="sound-control-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
              <button
                type="submit"
                className="sound-save-btn"
                disabled={savingSettings}
                data-testid="save-sound-settings-btn"
              >
                {savingSettings ? 'Salvando...' : 'Salvar Preferências'}
              </button>
            </div>
          </form>

          {/* Resumo do Dia com Alto Contraste */}
          <div className="sound-daily-summary-row">
            <div className="sound-summary-item">
              Vendas Hoje: <strong style={{ color: '#0f172a' }}>{daily?.sales_count_today ?? 0} pedidos</strong>
            </div>
            <div className="sound-summary-item">
              Faturamento Hoje: <strong style={{ color: '#059669' }}>R$ {daily?.sales_revenue_today?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div className="sound-summary-item">
              Status da Meta: <strong style={{ color: daily?.target_reached ? '#059669' : '#d97706' }}>
                {daily?.target_reached ? '🎉 Meta Diária Batida!' : 'Em Andamento'}
              </strong>
            </div>
          </div>
        </div>

        <MobilePushNotificationCard />
      </section>

      {/* Seção 4: Sons e Músicas por Produto */}
      <section style={{ marginTop: '28px' }}>
        <div className="section-heading">
          <div>
            <h3><Music size={22} color="#ec4899" /> Sons de Vendas & Músicas por Produto</h3>
            <p>Personalize o som de comemoração individual de cada produto ou faça o upload de músicas em MP3 exclusivas.</p>
          </div>
        </div>

        <div className="sound-panel-card" data-testid="products-sound-card">
          {!Array.isArray(products) || products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: '#64748b' }} data-testid="empty-products-sound-msg">
              Nenhum produto cadastrado no catálogo ainda.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} data-testid="products-sound-list">
              {products.map((prod) => {
                const soundBadge = getProductSoundBadge(prod);
                return (
                  <div
                    key={prod.id}
                    data-testid={`product-sound-row-${prod.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: '#f8fafc',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      flexWrap: 'wrap',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14.5px', color: '#0f172a' }}>
                        {prod.name}
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                        R$ {Number(prod.price_brl || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} • /{prod.slug}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        data-testid={`product-sound-badge-${prod.id}`}
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          color: soundBadge.color,
                          backgroundColor: soundBadge.bg,
                        }}
                      >
                        🎵 {soundBadge.label}
                      </span>

                      <button
                        type="button"
                        className="sound-test-btn"
                        onClick={() => handlePlayProductSound(prod)}
                        data-testid={`test-product-sound-btn-${prod.id}`}
                        title="Ouvir som deste produto"
                      >
                        <Play size={14} /> Ouvir
                      </button>

                      <button
                        type="button"
                        className="sound-save-btn"
                        style={{ padding: '7px 12px', fontSize: '12.5px', display: 'flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => {
                          setSelectedProductForSound(prod);
                          setIsSoundModalOpen(true);
                        }}
                        data-testid={`open-product-sound-btn-${prod.id}`}
                      >
                        <Music size={14} /> Trocar Som / Upload MP3
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Modal de Comemoração / Detalhes */}
      <AchievementCelebrationModal
        isOpen={Boolean(selectedAchievement)}
        achievement={selectedAchievement}
        onClose={() => setSelectedAchievement(null)}
      />

      {/* Modal de Upload e Troca de Som por Produto */}
      <ProductSoundModal
        isOpen={isSoundModalOpen}
        product={selectedProductForSound}
        onClose={() => {
          setIsSoundModalOpen(false);
          setSelectedProductForSound(null);
        }}
        onSoundUpdated={() => loadData()}
      />
    </div>
  );
}
