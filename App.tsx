/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useCallback } from 'react';
import LoginPage from './components/DebugModal';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import Dashboard from './components/StartScreen';
import AuditLogPage from './components/AdjustmentPanel'; // Spiritually AuditLogPage
import UserManagementPage from './components/CropPanel'; // Spiritually UserManagementPage
import RoleManagementPage from './components/RoleManagementPage';
import ServicesPage from './components/Spinner';
import ServiceDetail from './components/ServiceDetail';
import ProductsPage from './components/ProductSelector';
import CategoriesPage from './components/EditorCanvas';
import { ToastProvider } from './components/ToolOptions';
import type { ProductFilter, User } from './types';
// FIX: Corrected import path for geminiService.
import { api } from './services/geminiService';

type View = 'dashboard' | 'products' | 'movements' | 'suppliers' | 'categories' | 'services' | 'serviceDetail' | 'users' | 'audit' | 'roles';

const AppStyles = () => (
    <style>{`
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .fade-in {
      animation: fadeIn 0.5s ease-out forwards;
    }
    .animate-fade-in-down {
      animation: fadeInDown 0.3s ease-out forwards;
    }
    @keyframes fadeInDown {
        from {
            opacity: 0;
            transform: translate3d(0, -20%, 0);
        }
        to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
        }
    }
  `}</style>
);


const App: React.FC = () => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [currentView, setCurrentView] = useState<View>('dashboard');
    const [productFilter, setProductFilter] = useState<ProductFilter | null>(null);
    const [selectedService, setSelectedService] = useState<{ id: string, name: string } | null>(null);

    const handleLoginSuccess = (user: User) => {
        setCurrentUser(user);
    };

    const handleLogout = () => {
        api.logout();
        setCurrentUser(null);
        setCurrentView('dashboard');
        setProductFilter(null);
        setSelectedService(null);
    };

    const handleNavigate = (view: View, options: ProductFilter = {}) => {
        setCurrentView(view);
        if (view === 'serviceDetail' && options.serviceId && options.serviceName) {
            setSelectedService({ id: options.serviceId, name: options.serviceName });
            setProductFilter(null);
        } else if (view !== 'serviceDetail') {
            setSelectedService(null);
        }
        
        const { serviceId: _ignoredSI, serviceName: _ignoredSN, ...filterProps } = options;
        if (Object.keys(filterProps).length > 0) {
            setProductFilter(filterProps);
        } else if (view !== 'products') {
            setProductFilter(null);
        }
    };
    
    const renderContent = () => {
        if (!currentUser) return null;
        switch (currentView) {
            case 'dashboard':
                return <Dashboard onNavigate={handleNavigate} currentView={currentView} />;
            case 'products':
                return <ProductsPage filter={productFilter} onNavigate={handleNavigate} currentUser={currentUser} />;
            case 'audit':
                return <AuditLogPage currentUser={currentUser} />;
            case 'users':
                return <UserManagementPage currentUser={currentUser} />;
            case 'roles':
                return <RoleManagementPage currentUser={currentUser} />;
            case 'categories':
                 return <CategoriesPage onNavigate={handleNavigate} currentUser={currentUser} />;
            case 'services':
                 return <ServicesPage onNavigate={handleNavigate} currentUser={currentUser} />;
            case 'serviceDetail':
                return selectedService ? <ServiceDetail serviceId={selectedService.id} serviceName={selectedService.name} onNavigate={handleNavigate} currentUser={currentUser} /> : <ServicesPage onNavigate={handleNavigate} currentUser={currentUser} />;
            default:
                return <Dashboard onNavigate={handleNavigate} currentView={currentView} />;
        }
    };

    if (!currentUser) {
        return <LoginPage onLoginSuccess={handleLoginSuccess} />;
    }

    return (
        <ToastProvider>
            <AppStyles />
            <div className="flex h-screen bg-gray-100">
                <Toolbar currentView={currentView} onNavigate={handleNavigate} currentUser={currentUser} />
                <div className="flex flex-col flex-1">
                    <Header onLogout={handleLogout} currentUser={currentUser} />
                    <main className="flex-1 p-6 overflow-y-auto">
                        {renderContent()}
                    </main>
                </div>
            </div>
        </ToastProvider>
    );
};

export default App;