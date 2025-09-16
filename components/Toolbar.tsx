/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { EssticLogo, ChartBarIcon, BoxIcon, ClipboardDocumentListIcon, UsersIcon, TagIcon, BuildingOfficeIcon, KeyIcon } from './icons';
import type { User, Permission } from '../types';

type View = 'dashboard' | 'products' | 'movements' | 'suppliers' | 'categories' | 'services' | 'serviceDetail' | 'users' | 'audit' | 'roles';

interface ToolbarProps {
    currentView: View;
    onNavigate: (view: View) => void;
    currentUser: User;
}

const NavLink: React.FC<{
    view: View,
    label: string,
    icon: React.ElementType,
    currentView: View,
    onNavigate: (view: View) => void;
}> = ({ view, label, icon: Icon, currentView, onNavigate }) => {
    const isActive = currentView === view;
    const baseClasses = "flex items-center px-4 py-3 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors duration-200";
    const activeClasses = "bg-blue-100 text-blue-700 font-semibold";
    return (
        <a
            href="#"
            onClick={(e) => { e.preventDefault(); onNavigate(view); }}
            className={`${baseClasses} ${isActive ? activeClasses : ''}`}
        >
            <Icon className="w-5 h-5 mr-3" />
            <span className="mx-4">{label}</span>
        </a>
    );
};

const Toolbar: React.FC<ToolbarProps> = ({ currentView, onNavigate, currentUser }) => {
    const userPermissions = currentUser.permissions || [];
    
    const navItems: { id: View; label: string; icon: React.ElementType; requiredPermissions: Permission[] }[] = [
        { id: 'dashboard', label: 'Tableau de bord', icon: ChartBarIcon, requiredPermissions: [] }, // Everyone can see dashboard
        { id: 'products', label: 'Produits', icon: BoxIcon, requiredPermissions: ['MANAGE_INVENTORY', 'VIEW_INVENTORY'] },
        { id: 'categories', label: 'Catégories', icon: TagIcon, requiredPermissions: ['MANAGE_INVENTORY', 'VIEW_INVENTORY'] },
        { id: 'services', label: 'Services', icon: BuildingOfficeIcon, requiredPermissions: ['MANAGE_INVENTORY', 'VIEW_INVENTORY'] },
        { id: 'audit', label: 'Journal d\'Audit', icon: ClipboardDocumentListIcon, requiredPermissions: ['VIEW_AUDIT_LOG'] },
        { id: 'users', label: 'Utilisateurs', icon: UsersIcon, requiredPermissions: ['MANAGE_USERS_AND_ROLES'] },
        { id: 'roles', label: 'Gestion des Rôles', icon: KeyIcon, requiredPermissions: ['MANAGE_USERS_AND_ROLES'] },
    ];

    const visibleNavItems = navItems.filter(item => {
        if (item.requiredPermissions.length === 0) return true;
        return item.requiredPermissions.some(p => userPermissions.includes(p));
    });

    return (
        <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
            <div className="flex items-center space-x-2 px-4 border-b h-16 shrink-0">
                <EssticLogo className="h-10 w-auto" />
                <span className="text-lg font-semibold text-gray-800">ESSTIC Inventaire</span>
            </div>
            <nav className="flex-grow p-4 space-y-2">
                {visibleNavItems.map(item => (
                    <NavLink
                        key={item.id}
                        view={item.id}
                        label={item.label}
                        icon={item.icon}
                        currentView={currentView}
                        onNavigate={onNavigate}
                    />
                ))}
            </nav>
        </aside>
    );
};

export default Toolbar;