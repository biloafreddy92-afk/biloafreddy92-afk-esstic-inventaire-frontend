/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback, useMemo } from 'react';
// FIX: Corrected import path for geminiService.
import { api } from '../services/geminiService';
import type { AuditLog, User } from '../types';

const AuditLogPage: React.FC<{currentUser: User}> = ({currentUser}) => {
    const [logs, setLogs] = useState<AuditLog[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const logData = await api.getAuditLogs();
        setLogs(logData);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);
    
    const ACTION_TYPES: Record<string, {label: string, color: string}> = {
        USER_LOGIN: { label: "Connexion", color: "bg-blue-100 text-blue-800" },
        USER_LOGOUT: { label: "Déconnexion", color: "bg-gray-100 text-gray-800" },
        USER_CREATE: { label: "Création Utilisateur", color: "bg-green-100 text-green-800" },
        USER_UPDATE: { label: "MàJ Utilisateur", color: "bg-yellow-100 text-yellow-800" },
        USER_DELETE: { label: "Supp. Utilisateur", color: "bg-red-100 text-red-800" },
        PRODUCT_CREATE: { label: "Création Produit", color: "bg-green-100 text-green-800" },
        PRODUCT_UPDATE: { label: "MàJ Produit", color: "bg-yellow-100 text-yellow-800" },
        PRODUCT_BULK_DELETE: { label: "Supp. Produits", color: "bg-red-100 text-red-800" },
        STOCK_MOVEMENT: { label: "Mouvement Stock", color: "bg-indigo-100 text-indigo-800" },
        DEFAULT: { label: "Action", color: "bg-gray-100 text-gray-800" },
    }

    const getActionBadge = (action: string) => {
        const type = Object.keys(ACTION_TYPES).find(key => action.startsWith(key)) || 'DEFAULT';
        const { label, color } = ACTION_TYPES[type];
        return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${color}`}>{label}</span>
    }


    if (!currentUser.permissions?.includes('VIEW_AUDIT_LOG')) {
        return (
            <div className="text-center py-10">
                <h1 className="text-2xl font-bold text-red-600">Accès non autorisé</h1>
                <p className="text-gray-600 mt-2">Vous n'avez pas les permissions nécessaires pour consulter cette page.</p>
            </div>
        );
    }
    
    return (
        <div className="fade-in">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-semibold text-gray-800">Journal d'Audit</h1>
            </div>
            
            <div className="overflow-x-auto bg-white rounded-lg shadow-md">
                <table className="min-w-full text-sm divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Utilisateur</th>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Action</th>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Détails</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={4} className="text-center py-8 text-gray-500">Chargement du journal...</td></tr>
                        ) : logs.map(log => (
                            <tr key={log.id}>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500">{new Date(log.timestamp).toLocaleString('fr-FR')}</td>
                                <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{log.userName}</td>
                                <td className="px-6 py-4 whitespace-nowrap">{getActionBadge(log.action)}</td>
                                <td className="px-6 py-4 text-gray-500">{log.details}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AuditLogPage;