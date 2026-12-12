import React, { useState, useEffect } from 'react';
import { Users, Terminal, Database, ShieldAlert, Activity, Server } from 'lucide-react';
import UserManagement from '../UserManagement';
import LogManagement from '../LogManagement';
import AutomatedBackup from '../AutomatedBackup';
import SecurityManagement from '../security/SecurityManagement';
import DatabasePoolMonitor from './DatabasePoolMonitor';

export default function SystemHub({ currentUser, initialTab = 'users' }) {
  const [activeSubTab, setActiveSubTab] = useState(initialTab || 'users');

  useEffect(() => {
    if (initialTab) {
      setActiveSubTab(initialTab);
    }
  }, [initialTab]);

  return (
    <div className="hub-container" data-testid="system-hub-container">
      {/* Top Navigation Tabs */}
      <div
        className="sales-tabs-bar"
        style={{
          padding: '0 24px',
          paddingTop: '16px',
          marginBottom: '0',
          backgroundColor: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          overflowX: 'auto',
          whiteSpace: 'nowrap',
          display: 'flex',
          gap: '8px',
        }}
      >
        <button
          type="button"
          className={`sales-tab-btn ${activeSubTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('users')}
          data-testid="tab-system-users"
          style={{ flexShrink: 0 }}
        >
          <Users size={16} />
          Gestão de Usuários
        </button>

        <button
          type="button"
          className={`sales-tab-btn ${activeSubTab === 'logs' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('logs')}
          data-testid="tab-system-logs"
          style={{ flexShrink: 0 }}
        >
          <Terminal size={16} />
          Gerenciamento de Logs
        </button>

        <button
          type="button"
          className={`sales-tab-btn ${activeSubTab === 'backup' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('backup')}
          data-testid="tab-system-backup"
          style={{ flexShrink: 0 }}
        >
          <Database size={16} />
          Backup Automático
        </button>

        <button
          type="button"
          className={`sales-tab-btn ${activeSubTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('security')}
          data-testid="tab-system-security"
          style={{ flexShrink: 0 }}
        >
          <ShieldAlert size={16} />
          Escudo de Segurança & Blacklist
        </button>

        <button
          type="button"
          className={`sales-tab-btn ${activeSubTab === 'pool' ? 'active' : ''}`}
          onClick={() => setActiveSubTab('pool')}
          data-testid="tab-system-pool"
          style={{ flexShrink: 0 }}
        >
          <Server size={16} />
          Infraestrutura & Recursos
        </button>
      </div>

      {/* Tab Content */}
      <div>
        {activeSubTab === 'users' && <UserManagement currentUser={currentUser} />}
        {activeSubTab === 'logs' && <LogManagement currentUser={currentUser} />}
        {activeSubTab === 'backup' && <AutomatedBackup currentUser={currentUser} />}
        {activeSubTab === 'security' && <SecurityManagement currentUser={currentUser} />}
        {activeSubTab === 'pool' && <DatabasePoolMonitor currentUser={currentUser} />}
      </div>
    </div>
  );
}
