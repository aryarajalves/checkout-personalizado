import React, { useState, useEffect, useRef } from 'react';
import { Loader2, Save, UserCheck, CheckCircle2, AlertTriangle, Search, X } from 'lucide-react';

export default function AffiliateFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  loading = false,
}) {
  const isEditing = Boolean(initialData?.id);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const userDropdownRef = useRef(null);

  const [formData, setFormData] = useState({
    user_id: '',
    name: '',
    email: '',
    phone: '',
    document: '',
    affiliate_code: '',
    pix_key: '',
    pix_key_type: 'cpf',
    crypto_wallet: '',
    default_commission_percent: 20.0,
    is_active: true,
    notes: '',
  });

  const [errorMsg, setErrorMsg] = useState('');

  // Carrega lista de usuários do sistema para vinculação de afiliados
  useEffect(() => {
    if (!isOpen) return;

    const token = localStorage.getItem('auth_token');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    fetch('/api/v1/auth/users', { headers })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setUsers(Array.isArray(data) ? data : []);
      })
      .catch(() => setUsers([]));
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        user_id: initialData.user_id || '',
        name: initialData.name || '',
        email: initialData.email || '',
        phone: initialData.phone || '',
        document: initialData.document || '',
        affiliate_code: initialData.affiliate_code || '',
        pix_key: initialData.pix_key || '',
        pix_key_type: initialData.pix_key_type || 'cpf',
        crypto_wallet: initialData.crypto_wallet || '',
        default_commission_percent: initialData.default_commission_percent ?? 20.0,
        is_active: initialData.is_active ?? true,
        notes: initialData.notes || '',
      });
      if (initialData.user_id && users.length > 0) {
        const u = users.find((x) => x.id === initialData.user_id);
        setSelectedUser(u || null);
      }
    } else {
      setSelectedUser(null);
      setFormData({
        user_id: '',
        name: '',
        email: '',
        phone: '',
        document: '',
        affiliate_code: '',
        pix_key: '',
        pix_key_type: 'cpf',
        crypto_wallet: '',
        default_commission_percent: 20.0,
        is_active: true,
        notes: '',
      });
    }
    setErrorMsg('');
  }, [initialData, isOpen, users]);

  useEffect(() => {
    setIsUserDropdownOpen(false);
  }, [isOpen, initialData]);

  useEffect(() => {
    if (selectedUser) {
      setUserSearch(`${selectedUser.name} (${selectedUser.email})`);
    } else if (!initialData) {
      setUserSearch('');
    }
  }, [selectedUser, initialData]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  if (!isOpen) return null;

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    if (selectedUser && `${selectedUser.name} (${selectedUser.email})`.toLowerCase() === q) return true;
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );
  });

  const handleSelectUserOption = (u) => {
    if (!u) {
      setSelectedUser(null);
      setUserSearch('');
      setFormData((prev) => ({
        ...prev,
        user_id: '',
        name: '',
        email: '',
        phone: '',
        document: '',
        pix_key: '',
        affiliate_code: '',
      }));
      setIsUserDropdownOpen(false);
      return;
    }

    setSelectedUser(u);
    setUserSearch(`${u.name} (${u.email})`);
    setIsUserDropdownOpen(false);
    const cleanFirstWord = (u.name || '').trim().split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
    const suggestedCode = cleanFirstWord ? `${cleanFirstWord}10` : '';

    setFormData((prev) => ({
      ...prev,
      user_id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone || '',
      document: u.document || '',
      pix_key: u.pix_key || '',
      pix_key_type: u.pix_key_type || 'cpf',
      crypto_wallet: u.crypto_wallet || '',
      affiliate_code: prev.affiliate_code || suggestedCode,
    }));
    setErrorMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMsg('Selecione um usuário cadastrado para vincular a este parceiro afiliado.');
      return;
    }

    onSubmit({
      ...formData,
      default_commission_percent: parseFloat(formData.default_commission_percent) || 0,
    });
  };

  return (
    <div
      className="affiliate-modal-overlay"
      data-testid="affiliate-form-modal"
      onClick={(e) => {
        // Regra: NÃO fechar ao clicar fora do painel central
        e.stopPropagation();
      }}
    >
      <div
        className="affiliate-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '580px' }}
      >
        <div className="affiliate-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserCheck size={20} color="#0284c7" />
            <h3 style={{ margin: 0, fontSize: '17px', color: '#0f172a' }}>
              {isEditing ? 'Editar Parceiro Afiliado' : 'Novo Parceiro Afiliado'}
            </h3>
          </div>
        </div>

        {errorMsg && (
          <div style={{ margin: '12px 24px 0 24px', padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#b91c1c', fontSize: '13px' }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="affiliate-modal-body">
            {/* Seletor de Usuário Pesquisável */}
            <div className="affiliate-form-group" ref={userDropdownRef} style={{ position: 'relative' }}>
              <label style={{ fontWeight: 600, color: '#0f172a' }}>
                Selecionar Usuário da Plataforma (Afiliado) *
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search size={15} color="#64748b" style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }} />
                <input
                  type="text"
                  autoComplete="off"
                  name="affiliate_user_search_field"
                  value={userSearch}
                  onFocus={() => setIsUserDropdownOpen(true)}
                  onChange={(e) => {
                    setUserSearch(e.target.value);
                    setIsUserDropdownOpen(true);
                    if (selectedUser) {
                      setSelectedUser(null);
                      setFormData((prev) => ({ ...prev, user_id: '', name: '', email: '' }));
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setIsUserDropdownOpen(false);
                  }}
                  placeholder="Digite o nome ou e-mail do usuário..."
                  data-testid="input-search-affiliate-user"
                  style={{ width: '100%', fontSize: '14px', padding: '10px 34px 10px 36px' }}
                />
                {(userSearch || selectedUser) && (
                  <button
                    type="button"
                    onClick={() => handleSelectUserOption(null)}
                    title="Limpar seleção"
                    data-testid="clear-affiliate-user-btn"
                    style={{
                      position: 'absolute',
                      right: '8px',
                      background: 'transparent',
                      border: 'none',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {isUserDropdownOpen && (
                <div
                  data-testid="affiliate-user-dropdown"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    zIndex: 50,
                    marginTop: '4px',
                    maxHeight: '210px',
                    overflowY: 'auto',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '10px',
                    boxShadow: '0 10px 25px rgba(15, 23, 42, 0.12)',
                  }}
                >
                  {filteredUsers.length === 0 ? (
                    <div style={{ padding: '12px 14px', fontSize: '13px', color: '#64748b', textAlign: 'center' }}>
                      Nenhum usuário encontrado para "{userSearch}"
                    </div>
                  ) : (
                    filteredUsers.map((u) => {
                      const isSel = String(formData.user_id) === String(u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleSelectUserOption(u)}
                          data-testid={`affiliate-user-option-${u.id}`}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '10px 14px',
                            border: 'none',
                            borderBottom: '1px solid #f1f5f9',
                            backgroundColor: isSel ? '#eff6ff' : '#ffffff',
                            color: '#0f172a',
                            fontSize: '13.5px',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                          }}
                        >
                          <span>
                            <strong>{u.name}</strong>{' '}
                            <span style={{ color: '#64748b', fontSize: '12.5px' }}>({u.email})</span>
                          </span>
                          <span style={{ fontSize: '11.5px', fontWeight: 600, color: u.pix_key ? '#16a34a' : '#d97706', flexShrink: 0 }}>
                            {u.pix_key ? '✓ Pix OK' : '⚠️ Sem Pix'}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Preview dos dados sincronizados da conta do usuário */}
            {selectedUser ? (
              <div
                style={{
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '14px 16px',
                  marginBottom: '14px',
                }}
                data-testid="affiliate-user-preview"
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
                    {selectedUser.name}
                  </span>
                  {selectedUser.pix_key ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#16a34a' }}>
                      <CheckCircle2 size={14} /> Pix Configurado
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600, color: '#d97706' }}>
                      <AlertTriangle size={14} /> Pix Pendente
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '12.5px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div><strong>E-mail:</strong> {selectedUser.email}</div>
                  <div><strong>WhatsApp / Telefone:</strong> {selectedUser.phone || 'Não informado no perfil'}</div>
                  <div>
                    <strong>Chave Pix:</strong>{' '}
                    {selectedUser.pix_key ? (
                      <code>{selectedUser.pix_key} ({selectedUser.pix_key_type?.toUpperCase()})</code>
                    ) : (
                      <span style={{ color: '#d97706' }}>O afiliado pode preencher na tela de Meu Perfil</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '12px 14px',
                  backgroundColor: '#f0fdf4',
                  border: '1px solid #bbf7d0',
                  borderRadius: '8px',
                  marginBottom: '14px',
                  fontSize: '12.5px',
                  color: '#166534',
                }}
              >
                💡 Selecione o usuário cadastrado acima. Nome, e-mail, WhatsApp e Chave Pix são obtidos automaticamente do perfil dele.
              </div>
            )}

            {/* Configurações específicas de Afiliação */}
            <div className="affiliate-form-row">
              <div className="affiliate-form-group">
                <label>Código de Indicação (Ref Code)</label>
                <input
                  type="text"
                  className="affiliate-form-input"
                  placeholder="Ex: CARLOS10 (deixe vazio p/ auto)"
                  value={formData.affiliate_code}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      affiliate_code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                    })
                  }
                  data-testid="input-affiliate-code"
                />
              </div>

              <div className="affiliate-form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ margin: 0 }}>Comissão Padrão (%) *</label>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#0284c7' }}>
                    {formData.default_commission_percent !== '' ? `${formData.default_commission_percent}%` : '0%'}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="0.5"
                    value={formData.default_commission_percent !== '' ? formData.default_commission_percent : 0}
                    onChange={(e) => setFormData({ ...formData, default_commission_percent: e.target.value })}
                    data-testid="slider-affiliate-default-commission"
                    style={{
                      flex: 1,
                      height: '6px',
                      cursor: 'pointer',
                      accentColor: '#0284c7',
                    }}
                  />
                  <div style={{ position: 'relative', width: '80px' }}>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      required
                      className="affiliate-form-input"
                      placeholder="20.0"
                      value={formData.default_commission_percent}
                      onChange={(e) => setFormData({ ...formData, default_commission_percent: e.target.value })}
                      data-testid="input-affiliate-commission"
                      style={{ width: '100%', textAlign: 'center', paddingRight: '18px' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        right: '6px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: '12px',
                        color: '#94a3b8',
                        pointerEvents: 'none',
                      }}
                    >
                      %
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="affiliate-form-group">
              <label>Status do Afiliado</label>
              <select
                className="affiliate-form-select"
                value={formData.is_active ? 'true' : 'false'}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'true' })}
                data-testid="select-affiliate-status"
              >
                <option value="true">Ativo (recebe comissões e links válidos)</option>
                <option value="false">Inativo / Pausado</option>
              </select>
            </div>
          </div>

          {/* Rodapé: exatamente 1 botão de cancelar e 1 botão de ação principal */}
          <div className="affiliate-modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
              data-testid="cancel-affiliate-btn"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary-affiliate"
              disabled={loading}
              data-testid="btn-submit-affiliate"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  Salvando...
                </>
              ) : (
                <>
                  <Save size={16} />
                  {isEditing ? 'Atualizar Afiliado' : 'Cadastrar Afiliado'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
