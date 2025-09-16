/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useMemo } from 'react';
import type { Product, Category, Supplier, StockMovement, Service } from '../types';
import Modal from './AddProductModal';
import { UsersIcon, TagIcon } from './icons';

interface QuickStockEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (movements: Omit<StockMovement, 'id' | 'timestamp'>[]) => Promise<void>;
    products: Product[];
    categories: Category[];
    suppliers: Supplier[];
}

const QuickStockEntryModal: React.FC<QuickStockEntryModalProps> = ({ isOpen, onClose, onSave, products, categories, suppliers }) => {
    const [supplierId, setSupplierId] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [reason, setReason] = useState('Approvisionnement fournisseur');
    const [quantities, setQuantities] = useState<Record<string, number>>({});
    const [isSaving, setIsSaving] = useState(false);

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const categoryMatch = !categoryId || p.categoryId === categoryId;
            return categoryMatch;
        });
    }, [products, categoryId]);


    const handleQuantityChange = (productId: string, value: string) => {
        const quantity = parseInt(value, 10);
        setQuantities(prev => ({
            ...prev,
            [productId]: isNaN(quantity) || quantity < 0 ? 0 : quantity
        }));
    };
    
    const resetForm = () => {
        setSupplierId('');
        setCategoryId('');
        setReason('Approvisionnement fournisseur');
        setQuantities({});
        setIsSaving(false);
    };

    const handleCancel = () => {
        resetForm();
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!supplierId) {
            alert("Veuillez sélectionner un fournisseur.");
            return;
        }

        const movementsToSave = Object.entries(quantities)
            .filter(([_, quantity]) => quantity > 0)
            .map(([productId, quantity]) => ({
                productId,
                quantity,
                type: 'in' as const,
                reason: reason || 'Entrée rapide de stock',
            }));

        if (movementsToSave.length === 0) {
            alert("Veuillez entrer une quantité pour au moins un produit.");
            return;
        }
        
        setIsSaving(true);
        await onSave(movementsToSave);
        resetForm(); // Reset on success before closing
    };

    const inputStyle = "mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm";

    return (
        <Modal isOpen={isOpen} onClose={handleCancel} title="Entrée Rapide de Stock">
            <form onSubmit={handleSubmit} className="space-y-4">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="supplierId" className="block text-sm font-medium text-gray-700">Fournisseur</label>
                        <select id="supplierId" value={supplierId} onChange={e => setSupplierId(e.target.value)} required className={inputStyle}>
                            <option value="" disabled>-- Choisir un fournisseur --</option>
                            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                    <div>
                         <label htmlFor="reason" className="block text-sm font-medium text-gray-700">Raison du mouvement</label>
                         <input type="text" id="reason" value={reason} onChange={e => setReason(e.target.value)} className={inputStyle} />
                    </div>
                </div>

                <div className="border-t pt-4">
                     <label htmlFor="categoryId" className="block text-sm font-medium text-gray-700">Filtrer par catégorie</label>
                     <select id="categoryId" value={categoryId} onChange={e => setCategoryId(e.target.value)} className={inputStyle}>
                        <option value="">-- Toutes les catégories --</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                
                <div className="max-h-64 overflow-y-auto border rounded-md p-2 bg-gray-50">
                    <table className="min-w-full text-sm">
                        <thead className="sticky top-0 bg-gray-100">
                             <tr>
                                <th className="py-2 px-2 text-left font-semibold text-gray-600">Produit</th>
                                <th className="py-2 px-2 text-right font-semibold text-gray-600 w-24">Stock Actuel</th>
                                <th className="py-2 px-2 text-right font-semibold text-gray-600 w-28">Quantité à Ajouter</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.map(product => (
                                <tr key={product.id} className="border-b">
                                    <td className="py-2 px-2">
                                        <p className="font-medium text-gray-800">{product.name}</p>
                                        <p className="text-xs text-gray-500">{product.sku}</p>
                                    </td>
                                    <td className="py-2 px-2 text-right text-gray-600">{product.quantity}</td>
                                    <td className="py-2 px-2 text-right">
                                        <input
                                            type="number"
                                            min="0"
                                            value={quantities[product.id] || ''}
                                            onChange={e => handleQuantityChange(product.id, e.target.value)}
                                            className="w-24 text-right rounded-md border-gray-500 bg-gray-600 text-white shadow-sm focus:border-blue-400 focus:ring-blue-400 sm:text-sm"
                                            placeholder="0"
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="pt-4 flex justify-end space-x-2">
                    <button type="button" onClick={handleCancel} disabled={isSaving} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50">Annuler</button>
                    <button type="submit" disabled={isSaving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed">
                        {isSaving ? "Enregistrement..." : "Valider l'Entrée"}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default QuickStockEntryModal;