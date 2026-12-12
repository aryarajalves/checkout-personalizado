import React, { useState, useEffect } from 'react';
import { X, UserPlus, Eye, EyeOff, Check, AlertCircle } from 'lucide-react';

const PASSWORD_RULES = [
  { id: 'length', label: 'Mínimo de 12 caracteres', test: (v) => v.length >= 12 },
  { id: 'lower', label: 'Pelo menos 1 letra minúscula', test: (v) => /[a-z]/.test(v) },
  { id: 'upper', label: 'Pelo menos 1 letra maiúscula', test: (v) => /[A-Z]/.test(v) },
  { id: 'number', label: 'Pelo menos 1 número', test: (v) => /\d/.test(v) },
  { id: 'special', label: 'Pelo menos 1 caractere especial (!@#$...)', test: (v) => /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/`~]/.test(v) },
];

export default function CreateUserModal({ isOpen, onClose, onCreateUser, loading = false }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('user');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [unlocked, setUnlocked] = useState({});

  useEffect(() => {
    if (isOpen) {
      setName('');
      setEmail('');
      setPhone('');
      setRole('user');
      setPassword('');
      setShowPassword(false);
      setErrorMsg('');
      setUnlocked({});
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const isPasswordValid = PASSWORD_RULES.every((rule) => rule.test(password));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Informe o nome completo (mínimo 2 caracteres).');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Informe um e-mail válido.');
      return;
    }
    if (!isPasswordValid) {
      setErrorMsg('A senha não atende a todos os requisitos mínimos de segurança.');
      return;
    }

    try {
      await onCreateUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        role,
        password,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao criar usuário.');
    }
  };

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      data-testid="create-user-modal"
    >
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserPlus size={18} color="#0284c7" />
            <h3>Criar Usuário</h3>
          </div>
          <button
            type="button"
            className="close-modal-btn"
            onClick={onClose}
            disabled={loading}
            data-testid="close-create-user-modal-btn"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" autoComplete="off" noValidate>
          {errorMsg && (
            <div
              data-testid="create-user-error"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: '13px',
              }}
            >
              <AlertCircle size={15} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="create-user-name">Nome *</label>
            <input
              id="create-user-name"
              name="create_user_full_name"
              type="text"
              autoComplete="off"
              readOnly={!unlocked.name}
              onFocus={() => setUnlocked((p) => ({ ...p, name: true }))}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: João da Silva"
              data-testid="input-create-user-name"
            />
          </div>

          <div className="form-group">
            <label htmlFor="create-user-email">E-mail *</label>
            <input
              id="create-user-email"
              name="create_user_email_addr"
              type="email"
              autoComplete="off"
              readOnly={!unlocked.email}
              onFocus={() => setUnlocked((p) => ({ ...p, email: true }))}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@empresa.com"
              data-testid="input-create-user-email"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label htmlFor="create-user-phone">WhatsApp (Opcional)</label>
              <input
                id="create-user-phone"
                name="create_user_whatsapp"
                type="text"
                autoComplete="off"
                readOnly={!unlocked.phone}
                onFocus={() => setUnlocked((p) => ({ ...p, phone: true }))}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                data-testid="input-create-user-phone"
              />
            </div>

            <div className="form-group">
              <label htmlFor="create-user-role">Tipo de Usuário</label>
              <select
                id="create-user-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                data-testid="select-create-user-role"
              >
                <option value="user">Usuário comum</option>
                <option value="admin">Administrador (Admin)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="create-user-password">Senha *</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                id="create-user-password"
                name="create_user_secret_pwd"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                readOnly={!unlocked.password}
                onFocus={() => setUnlocked((p) => ({ ...p, password: true }))}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 12 caracteres"
                data-testid="input-create-user-password"
                style={{ width: '100%', paddingRight: '38px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                data-testid="toggle-create-user-password"
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div
              data-testid="create-user-password-rules"
              style={{
                marginTop: '8px',
                padding: '10px 12px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              {PASSWORD_RULES.map((rule) => {
                const ok = rule.test(password);
                return (
                  <div
                    key={rule.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      color: ok ? '#16a34a' : '#64748b',
                      fontWeight: ok ? 600 : 400,
                    }}
                  >
                    <Check size={13} color={ok ? '#16a34a' : '#cbd5e1'} />
                    <span>{rule.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              onClick={onClose}
              className="cancel-btn"
              disabled={loading}
              data-testid="cancel-create-user-btn"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="primary-btn"
              disabled={loading}
              data-testid="submit-create-user-btn"
            >
              {loading ? 'Criando...' : 'Criar Usuário'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
