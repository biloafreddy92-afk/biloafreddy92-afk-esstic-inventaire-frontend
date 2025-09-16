/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback, useMemo } from 'react';
// FIX: Corrected import path for geminiService.
import { api } from '../services/geminiService';
import type { Product, StockMovement, Category, ProductFilter, ServiceStock, User } from '../types';
import { BoxIcon, TagIcon, PlusIcon } from './icons';
import Modal from './AddProductModal';
import StockMovementForm from './ImageUploader'; // Spiritually StockMovementForm
import BarChart from './BarChart';
import AssignStockModal from './AssignStockModal';
import { useToast } from './ToolOptions';

type View = 'dashboard' | 'products' | 'movements' | 'suppliers' | 'categories' | 'services' | 'serviceDetail' | 'users' | 'audit' | 'roles';

interface ServiceDetailProps {
  serviceId: string;
  serviceName: string;
  onNavigate: (view: View, options?: ProductFilter) => void;
  currentUser: User;
}

const StockStatusBadge: React.FC<{ lowStockThreshold: number; totalQuantity: number }> = ({ lowStockThreshold, totalQuantity }) => {
    if (totalQuantity === 0) {
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">En rupture</span>;
    }
    if (totalQuantity > 0 && totalQuantity <= lowStockThreshold) {
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">Stock bas</span>;
    }
    return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">En stock</span>;
};


const ServiceDetail: React.FC<ServiceDetailProps> = ({ serviceId, serviceName, onNavigate, currentUser }) => {
    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [serviceStocks, setServiceStocks] = useState<ServiceStock[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isOutModalOpen, setIsOutModalOpen] = useState(false);
    const { addToast } = useToast();

    const canManageStock = currentUser.permissions?.includes('MANAGE_INVENTORY');

    const fetchData = useCallback(async () => {
        setLoading(true);
        const [prodData, movData, catData, ssData] = await Promise.all([
            api.getProducts(),
            api.getStockMovements(),
            api.getCategories(),
            api.getServiceStocks(),
        ]);
        setAllProducts(prodData);
        setMovements(movData);
        setCategories(catData);
        setServiceStocks(ssData);
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const serviceProducts = useMemo((): Product[] => {
        const stocksForThisService = serviceStocks.filter(ss => ss.serviceId === serviceId);
        const productsInService: Product[] = [];
        stocksForThisService.forEach(ss => {
            const productInfo = allProducts.find(p => p.id === ss.productId);
            if (productInfo) {
                productsInService.push({
                    ...productInfo,
                    quantity: ss.quantity, // Override total quantity with service-specific quantity
                });
            }
        });
        return productsInService;
    }, [allProducts, serviceStocks, serviceId]);
    
    const serviceMovements = useMemo(() => 
        movements.filter(m => m.serviceId === serviceId),
    [movements, serviceId]);
    
    const getProductName = (productId: string) => allProducts.find(p => p.id === productId)?.name || 'Produit inconnu';
    const getCategoryName = (categoryId: string) => categories.find(c => c.id === categoryId)?.name || 'N/A';

    const stats = useMemo(() => {
        const stockValue = serviceProducts.reduce((sum, p) => sum + (p.purchasePrice * p.quantity), 0);
        const productCategories = new Set(serviceProducts.map(p => p.categoryId)).size;
        return {
            totalProducts: serviceProducts.length,
            stockValue,
            productCategories,
        };
    }, [serviceProducts]);
    
    const chartData = useMemo(() => {
        if (serviceProducts.length === 0) return [];
        const countByCategory = serviceProducts.reduce((acc, product) => {
            const categoryName = getCategoryName(product.categoryId);
            acc[categoryName] = (acc[categoryName] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#6366F1'];
        
        return Object.entries(countByCategory)
            .map(([name, count], index) => ({
                label: name,
                value: count,
                color: colors[index % colors.length]
            }))
            .sort((a, b) => b.value - a.value);
    }, [serviceProducts, categories]);

    const unassignedQuantities = useMemo(() => {
        const assignedMap = new Map<string, number>();
        serviceStocks.forEach(ss => {
            assignedMap.set(ss.productId, (assignedMap.get(ss.productId) || 0) + ss.quantity);
        });

        const unassignedMap = new Map<string, number>();
        allProducts.forEach(p => {
            const assigned = assignedMap.get(p.id) || 0;
            const unassigned = p.quantity - assigned;
            unassignedMap.set(p.id, unassigned < 0 ? 0 : unassigned);
        });
        return unassignedMap;
    }, [allProducts, serviceStocks]);

    const handleOpenAssignModal = useCallback(() => {
        setIsAssignModalOpen(true);
    }, []);
    
    const handleOpenOutModal = useCallback(() => {
        if (serviceProducts.length === 0) {
            addToast({ type: 'info', message: "Aucun produit n'est assigné à ce service pour effectuer une sortie." });
            return;
        }
        setIsOutModalOpen(true);
    }, [serviceProducts, addToast]);


    const handleCloseAssignModal = () => setIsAssignModalOpen(false);
    const handleCloseOutModal = () => setIsOutModalOpen(false);
    
    const handleSaveAssignments = async (assignments: { productId: string, quantity: number, reason: string }[]) => {
        try {
            await api.assignStockToService(assignments, serviceId);
            addToast({ type: 'success', message: 'Matériel affecté au service avec succès.' });
            await fetchData();
            handleCloseAssignModal();
        } catch (error) {
            const message = (error as Error).message || 'Une erreur est survenue.';
            addToast({ type: 'error', message });
        }
    };
    
    const handleSaveOutMovement = async (movementData: Omit<StockMovement, 'id' | 'timestamp'>) => {
        try {
            await api.addStockMovement({ ...movementData, serviceId });
            addToast({ type: 'success', message: 'Mouvement de stock enregistré avec succès.' });
            await fetchData();
            handleCloseOutModal();
        } catch (error) {
            const message = (error as Error).message || 'Une erreur est survenue.';
            addToast({ type: 'error', message });
        }
    };

    if (loading) return <p className="text-center py-8 text-gray-500">Chargement...</p>;

    return (
        <div className="fade-in">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center">
                    <button onClick={() => onNavigate('services')} className="text-blue-600 hover:text-blue-800 mr-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    </button>
                    <h1 className="text-3xl font-semibold text-gray-800">Service : <span className="text-blue-600">{serviceName}</span></h1>
                </div>
                {canManageStock && (
                 <div className="flex space-x-2">
                     <button onClick={handleOpenAssignModal} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">
                        <PlusIcon className="w-5 h-5 mr-2" />
                        Nouvelle Entrée
                    </button>
                    <button onClick={handleOpenOutModal} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700">
                        <PlusIcon className="w-5 h-5 mr-2" />
                        Nouvelle Sortie
                    </button>
                 </div>
                )}
            </div>

            <div className="grid gap-6 mb-8 md:grid-cols-3">
                <div className="flex items-center p-5 bg-white rounded-lg shadow-md">
                    <div className="p-3 mr-4 text-green-500 bg-green-100 rounded-full"><BoxIcon className="w-6 h-6" /></div>
                    <div><p className="mb-1 text-sm font-medium text-gray-600">Produits au total</p><p className="text-2xl font-semibold text-gray-700">{stats.totalProducts}</p></div>
                </div>
                <div className="flex items-center p-5 bg-white rounded-lg shadow-md">
                    <div className="p-3 mr-4 text-blue-500 bg-blue-100 rounded-full"><TagIcon className="w-6 h-6" /></div>
                    <div><p className="mb-1 text-sm font-medium text-gray-600">Catégories</p><p className="text-2xl font-semibold text-gray-700">{stats.productCategories}</p></div>
                </div>
                <div className="flex items-center p-5 bg-white rounded-lg shadow-md">
                    <div className="p-3 mr-4 text-orange-500 bg-orange-100 rounded-full"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v.01M12 6v.01M12 18v-2m0-2v-2m0-2v-2m0-2V7.99M12 18V9.01M12 6.01V6" ></path></svg></div>
                    <div><p className="mb-1 text-sm font-medium text-gray-600">Valeur du stock</p><p className="text-2xl font-semibold text-gray-700">{stats.stockValue.toLocaleString('fr-CM', { style: 'currency', currency: 'XAF' })}</p></div>
                </div>
            </div>

            <div className="mb-8"><BarChart title="Répartition du Matériel par Catégorie" data={chartData}/></div>

            <div className="mb-8">
                <h2 className="text-2xl font-semibold text-gray-700 mb-4">Matériel Disponible</h2>
                 <div className="overflow-x-auto bg-white rounded-lg shadow-md">
                    <table className="min-w-full text-sm divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Produit</th>
                                <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Catégorie</th>
                                <th className="px-6 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Quantité Affectée</th>
                                <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Statut Global</th>
                            </tr>
                        </thead>
                         <tbody className="bg-white divide-y divide-gray-200">
                            {serviceProducts.length > 0 ? serviceProducts.map(p => {
                                const globalProduct = allProducts.find(ap => ap.id === p.id);
                                return (
                                <tr key={p.id}>
                                    <td className="px-6 py-4 whitespace-nowrap"><div className="font-medium text-gray-900">{p.name}</div><div className="text-xs text-gray-500">{p.sku}</div></td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">{getCategoryName(p.categoryId)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right font-semibold text-gray-700">{p.quantity}</td>
                                    <td className="px-6 py-4 whitespace-nowrap"><StockStatusBadge lowStockThreshold={p.lowStockThreshold} totalQuantity={globalProduct?.quantity || 0} /></td>
                                </tr>
                            )}) : <tr><td colSpan={4} className="text-center py-8 text-gray-500">Aucun produit assigné.</td></tr>}
                         </tbody>
                    </table>
                </div>
            </div>

            <div>
                 <h2 className="text-2xl font-semibold text-gray-700 mb-4">Historique des Mouvements</h2>
                 <div className="overflow-x-auto bg-white rounded-lg shadow-md">
                    <table className="min-w-full text-sm divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                             <tr>
                                <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Produit</th>
                                <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Type</th>
                                <th className="px-6 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Quantité</th>
                                <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Raison</th>
                            </tr>
                        </thead>
                         <tbody className="bg-white divide-y divide-gray-200">
                           {serviceMovements.length > 0 ? serviceMovements.map(mov => (
                                <tr key={mov.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">{new Date(mov.timestamp).toLocaleString('fr-FR')}</td>
                                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{getProductName(mov.productId)}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{mov.type === 'in' ? <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Entrée</span> : <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Sortie</span>}</td>
                                    <td className={`px-6 py-4 whitespace-nowrap text-right font-medium ${mov.type === 'in' ? 'text-green-600' : 'text-red-600'}`}>{mov.type === 'in' ? '+' : '-'}{mov.quantity}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">{mov.reason}</td>
                                </tr>
                           )) : <tr><td colSpan={5} className="text-center py-8 text-gray-500">Aucun mouvement pour ce service.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </div>

            {canManageStock && (
                <>
                    <AssignStockModal isOpen={isAssignModalOpen} onClose={handleCloseAssignModal} onSave={handleSaveAssignments} products={allProducts} categories={categories} unassignedQuantities={unassignedQuantities}/>
                    <Modal isOpen={isOutModalOpen} onClose={handleCloseOutModal} title="Nouvelle Sortie de Stock">
                        <StockMovementForm movementType="out" products={serviceProducts} categories={categories} onSave={handleSaveOutMovement} onCancel={handleCloseOutModal} serviceId={serviceId}/>
                    </Modal>
                </>
            )}
        </div>
    );
};

export default ServiceDetail;