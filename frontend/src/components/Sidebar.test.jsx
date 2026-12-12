import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import Sidebar from './Sidebar';

describe('Sidebar Component', () => {
  it('renders "AuraPay" title and logo', () => {
    render(<Sidebar />);
    expect(screen.getByText('AuraPay')).toBeInTheDocument();
    expect(screen.getByTestId('logo-icon')).toBeInTheDocument();
  });

  it('renders categorized menu sections and buttons only for superadmin', () => {
    // Superadmin vê as seções temáticas e os 4 módulos principais
    const superAdminUser = { name: 'Super Admin', email: 'admin@test.com', role: 'superadmin' };
    const { unmount } = render(<Sidebar user={superAdminUser} />);
    expect(screen.queryByText('Meus vídeos')).not.toBeInTheDocument();

    // Seções temáticas categorizadas
    expect(screen.getByTestId('nav-section-title-operation')).toHaveTextContent('Operação & Vendas');
    expect(screen.getByTestId('nav-section-title-management')).toHaveTextContent('Gestão & Sistema');

    // Botões dos Módulos Principais
    expect(screen.getByText('Vendas & Comercial')).toBeInTheDocument();
    expect(screen.getByText('Produtos & Marketing')).toBeInTheDocument();
    expect(screen.getByText('Financeiro')).toBeInTheDocument();
    expect(screen.getByText('Configurações & Sistema')).toBeInTheDocument();

    // Infraestrutura agora fica dentro de Configurações, não como botão solto na sidebar
    expect(screen.queryByText('Infraestrutura & Recursos')).not.toBeInTheDocument();
    unmount();

    // Usuário comum NÃO vê as seções de módulos de administração
    const regularUser = { name: 'Comum', email: 'comum@test.com', role: 'user' };
    render(<Sidebar user={regularUser} />);
    expect(screen.queryByTestId('nav-section-title-operation')).not.toBeInTheDocument();
    expect(screen.queryByText('Vendas & Comercial')).not.toBeInTheDocument();
  });

  it('triggers onSelectTab when module button is clicked', () => {
    const onSelectTabMock = vi.fn();
    const superAdminUser = { name: 'Super Admin', email: 'admin@test.com', role: 'superadmin' };
    render(<Sidebar user={superAdminUser} onSelectTab={onSelectTabMock} />);

    fireEvent.click(screen.getByText('Vendas & Comercial'));
    expect(onSelectTabMock).toHaveBeenCalledWith('sales');

    fireEvent.click(screen.getByText('Produtos & Marketing'));
    expect(onSelectTabMock).toHaveBeenCalledWith('products');

    fireEvent.click(screen.getByText('Financeiro'));
    expect(onSelectTabMock).toHaveBeenCalledWith('finance');

    fireEvent.click(screen.getByText('Configurações & Sistema'));
    expect(onSelectTabMock).toHaveBeenCalledWith('system');
  });

  it('triggers onLogout when logout button is clicked', () => {
    const onLogoutMock = vi.fn();
    render(<Sidebar onLogout={onLogoutMock} />);

    const logoutBtn = screen.getByTestId('logout-btn');
    fireEvent.click(logoutBtn);
    expect(onLogoutMock).toHaveBeenCalled();
  });
});
