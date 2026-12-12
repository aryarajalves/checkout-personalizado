import React, { useEffect } from 'react';
import { Trophy, Award, Sparkles, X, Share2, CheckCircle2 } from 'lucide-react';
import { soundEffects } from '../../services/soundEffects';

export default function AchievementCelebrationModal({
  isOpen,
  achievement,
  onClose,
}) {
  useEffect(() => {
    if (isOpen && achievement) {
      // Dispara fanfarra épica ao abrir o modal de comemoração
      soundEffects.playFanfare();
    }
  }, [isOpen, achievement]);

  if (!isOpen || !achievement) return null;

  const isRevenue = achievement.category === 'revenue';

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Desbloqueei a conquista ${achievement.title} no AuraPay!`,
        text: `Acabei de alcançar o marco de ${achievement.title} (${achievement.description}) no AuraPay! 🚀`,
        url: window.location.origin,
      }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(
        `🏆 Alcancei a conquista "${achievement.title}" no AuraPay! Faturamento bruto desbloqueado: R$ ${achievement.target_value?.toLocaleString('pt-BR')}`
      );
      alert('Texto da conquista copiado para a área de transferência!');
    }
  };

  return (
    <div
      className="celebration-backdrop"
      data-testid="achievement-celebration-backdrop"
    >
      <div
        className="celebration-modal"
        data-testid="achievement-celebration-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebration-title"
      >
        <div className="celebration-icon-huge" data-testid="celebration-icon-box">
          {isRevenue ? <Trophy size={42} /> : <Award size={42} />}
        </div>

        <div className="hero-badge-tag" style={{ margin: '0 auto 12px auto' }}>
          <Sparkles size={12} />
          {achievement.unlocked ? 'Conquista Desbloqueada' : 'Detalhes do Marco'}
        </div>

        <h2 id="celebration-title" className="celebration-title">
          {achievement.title}
        </h2>

        <p className="celebration-subtitle">
          {achievement.description}
          {achievement.unlocked_at && (
            <span style={{ display: 'block', marginTop: '6px', fontSize: '12px', color: '#10b981' }}>
              ✓ Conquistado em {new Date(achievement.unlocked_at).toLocaleDateString('pt-BR')}
            </span>
          )}
        </p>

        <div className="celebration-actions">
          <button
            type="button"
            className="celebration-close-btn"
            onClick={onClose}
            data-testid="celebration-close-btn"
          >
            Fechar
          </button>
          <button
            type="button"
            className="sound-save-btn"
            onClick={handleShare}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            data-testid="celebration-share-btn"
          >
            <Share2 size={16} /> Compartilhar
          </button>
        </div>
      </div>
    </div>
  );
}
