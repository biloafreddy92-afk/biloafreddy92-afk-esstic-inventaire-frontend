/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect, useMemo, useCallback } from 'react';
// FIX: Corrected import path for geminiService.
import { api } from '../services/geminiService';
import type { Product, StockMovement, ProductFilter, ServiceStock } from '../types';
import { PlusIcon, BoxIcon, BanknotesIcon, ExclamationTriangleIcon } from './icons';

type View = 'dashboard' | 'products' | 'movements' | 'suppliers' | 'categories' | 'services' | 'serviceDetail' | 'users' | 'audit' | 'roles';

interface DashboardProps {
  onNavigate: (view: View, options?: ProductFilter) => void;
  currentView: View;
}

const Dashboard: React.FC<DashboardProps> = ({ onNavigate, currentView }) => {
    const [products, setProducts] = useState<Product[]>([]);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [serviceStocks, setServiceStocks] = useState<ServiceStock[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAlertVisible, setIsAlertVisible] = useState(true);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const [prodData, movData, ssData] = await Promise.all([
            api.getProducts(),
            api.getStockMovements(),
            api.getServiceStocks(),
        ]);
        setProducts(prodData);
        setMovements(movData);
        setServiceStocks(ssData);
        setLoading(false);
    }, []);

    useEffect(() => {
        if (currentView === 'dashboard') {
            fetchData();
            setIsAlertVisible(true);
        }
        
        const handleFocus = () => {
            if (currentView === 'dashboard') {
               fetchData();
               setIsAlertVisible(true);
            }
        };
        
        window.addEventListener('focus', handleFocus);
        
        return () => {
            window.removeEventListener('focus', handleFocus);
        };
    }, [currentView, fetchData]);

    const stats = useMemo(() => {
        const stockValue = products.reduce((sum, p) => sum + (p.purchasePrice * p.quantity), 0);
        
        const assignedQuantities = new Map<string, number>();
        serviceStocks.forEach(ss => {
            assignedQuantities.set(ss.productId, (assignedQuantities.get(ss.productId) || 0) + ss.quantity);
        });

        const lowStockProductList = products.filter(p => {
            const assigned = assignedQuantities.get(p.id) || 0;
            const unassigned = p.quantity - assigned;
            return unassigned > 0 && unassigned <= p.lowStockThreshold;
        });

        return {
            totalProducts: products.length,
            stockValue,
            lowStockProducts: lowStockProductList.length,
            lowStockProductList,
        };
    }, [products, serviceStocks]);

    const recentMovements = useMemo(() => movements.slice(0, 5), [movements]);

    const getProductName = (productId: string) => {
        return products.find(p => p.id === productId)?.name || 'Produit inconnu';
    };

  return (
    <div className="fade-in">
        <h1 className="text-3xl font-semibold text-gray-800">Bienvenue, Admin!</h1>
        <p className="text-gray-500 mt-1">Voici un aperçu de votre inventaire.</p>
        
        {/* Low Stock Alert */}
        {!loading && stats.lowStockProducts > 0 && isAlertVisible && (
            <div className="mt-6 p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-800 rounded-r-lg shadow-md flex justify-between items-center animate-fade-in-down">
                <div>
                    <div className="flex items-center">
                        <ExclamationTriangleIcon className="w-6 h-6 mr-3" />
                        <p className="font-bold">{stats.lowStockProducts} produit(s) ont un stock disponible bas.</p>
                    </div>
                    <ul className="list-disc list-inside text-sm mt-2 ml-9">
                        {stats.lowStockProductList.slice(0, 3).map(p => <li key={p.id}>{p.name}</li>)}
                        {stats.lowStockProductList.length > 3 && <li>et {stats.lowStockProductList.length - 3} autre(s)...</li>}
                    </ul>
                </div>
                <div className="flex items-center space-x-4 shrink-0 ml-4">
                    <button 
                        onClick={() => onNavigate('products', { status: 'low_unassigned_stock' })} 
                        className="px-4 py-2 text-sm font-medium text-yellow-900 bg-yellow-300 rounded-md hover:bg-yellow-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 whitespace-nowrap"
                    >
                        Voir les produits
                    </button>
                    <button onClick={() => setIsAlertVisible(false)} className="text-yellow-600 hover:text-yellow-800">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>
        )}

        {/* Stat Cards */}
        <div className="grid gap-6 mt-6 mb-8 md:grid-cols-2 xl:grid-cols-3">
            <div className="flex items-center p-5 bg-white rounded-lg shadow-md">
                <div className="p-3 mr-4 text-orange-500 bg-orange-100 rounded-full">
                    <BanknotesIcon className="w-6 h-6" />
                </div>
                <div>
                    <p className="mb-1 text-sm font-medium text-gray-600">Valeur du stock</p>
                    <p className="text-2xl font-semibold text-gray-700">{loading ? '...' : stats.stockValue.toLocaleString('fr-CM', { style: 'currency', currency: 'XAF' })}</p>
                </div>
            </div>
            <div className="flex items-center p-5 bg-white rounded-lg shadow-md">
                <div className="p-3 mr-4 text-green-500 bg-green-100 rounded-full">
                    <BoxIcon className="w-6 h-6" />
                </div>
                <div>
                    <p className="mb-1 text-sm font-medium text-gray-600">Produits en stock</p>
                    <p className="text-2xl font-semibold text-gray-700">{loading ? '...' : stats.totalProducts}</p>
                </div>
            </div>
            <div className="flex items-center p-5 bg-white rounded-lg shadow-md">
                <div className="p-3 mr-4 text-red-500 bg-red-100 rounded-full">
                   <ExclamationTriangleIcon className="w-6 h-6" />
                </div>
                <div>
                    <p className="mb-1 text-sm font-medium text-gray-600">Alertes de stock (Disponible)</p>
                    <p className="text-2xl font-semibold text-gray-700">{loading ? '...' : stats.lowStockProducts}</p>
                </div>
            </div>
        </div>

        {/* Recent Activity & Quick Actions */}
        <div className="grid gap-6 md:grid-cols-5">
            <div className="md:col-span-3 p-6 bg-white rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Activité Récente</h3>
                {loading ? <p className="text-gray-500 text-center py-8">Chargement...</p> : 
                 recentMovements.length > 0 ? (
                    <ul className="divide-y divide-gray-200">
                        {recentMovements.map(mov => (
                            <li key={mov.id} className="py-3 flex justify-between items-center">
                                <div>
                                    <p className="text-sm font-medium text-gray-800">{getProductName(mov.productId)}</p>
                                    <p className="text-xs text-gray-500">{new Date(mov.timestamp).toLocaleString('fr-FR')}</p>
                                </div>
                                <div className={`text-sm font-semibold ${mov.type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                                    {mov.type === 'in' ? '+' : '-'}{mov.quantity}
                                </div>
                            </li>
                        ))}
                    </ul>
                 ) : (
                    <p className="text-gray-500 text-center py-8">Aucune activité récente à afficher.</p>
                 )}
            </div>
            <div className="md:col-span-2 p-6 bg-white rounded-lg shadow-md">
                <h3 className="text-lg font-semibold text-gray-700 mb-4">Actions Rapides</h3>
                <div className="flex flex-col space-y-3">
                     <button onClick={() => onNavigate('movements', { movementAction: 'in' })} className="flex items-center justify-center w-full px-4 py-3 text-sm font-medium leading-5 text-white transition-colors duration-150 bg-blue-600 border border-transparent rounded-lg active:bg-blue-600 hover:bg-blue-700 focus:outline-none focus:shadow-outline-blue">
                        <PlusIcon className="w-5 h-5 mr-2" />
                        <span>Enregistrer une entrée</span>
                    </button>
                    <button onClick={() => onNavigate('movements', { movementAction: 'out' })} className="flex items-center justify-center w-full px-4 py-3 text-sm font-medium leading-5 text-blue-700 transition-colors duration-150 bg-transparent border border-blue-600 rounded-lg hover:bg-blue-100 focus:outline-none focus:shadow-outline-blue">
                        <PlusIcon className="w-5 h-5 mr-2" />
                        <span>Enregistrer une sortie</span>
                    </button>
                </div>
            </div>
        </div>
    </div>
  );
};

export default Dashboard;