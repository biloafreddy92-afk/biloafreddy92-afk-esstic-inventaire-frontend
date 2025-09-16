/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useMemo } from 'react';
import type { Product, Category } from '../types';
import Modal from './AddProductModal';

interface AssignStockModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (assignments: { productId: string, quantity: number, reason: string }[]) => Promise<void>;
    products: Product[];
    categories: Category[];
    unassignedQuantities: Map<string, number>;
}

const AssignStockModal: React.FC<AssignStockModalProps> = ({ isOpen, onClose, onSave, products, categories, unassignedQuantities }) => {
    const [categoryId, setCategoryId] = useState('');
    const [reason, setReason] = useState('Affectation de stock');
    const [quantities, setQuantities] = useState<Record<string, number>>({});
    const [isSaving, setIsSaving] = useState(false);

    const filteredProducts = useMemo(() => {
        return products.filter(p => !categoryId || p.categoryId === categoryId);
    }, [products, categoryId]);

    const handleQuantityChange = (productId: string, value: string) => {
        const quantity = parseInt(value, 10);
        const available = unassignedQuantities.get(productId) || 0;
        const validQuantity = Math.max(0, Math.min(isNaN(quantity) ? 0 : quantity, available));
        setQuantities(prev => ({ ...prev, [productId]: validQuantity }));
    };
    
    const resetForm = () => {
        setCategoryId('');
        setReason('Affectation de stock');
        setQuantities({});
        setIsSaving(false);
    };

    const handleCancel = () => {
        resetForm();
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const assignmentsToSave = Object.entries(quantities)
            .filter(([_, quantity]) => quantity > 0)
            .map(([productId, quantity]) => ({
                productId,
                quantity,
                reason: reason || 'Affectation de stock',
            }));

        if (assignmentsToSave.length === 0) {
            alert("Veuillez entrer une quantité pour au moins un produit.");
            return;
        }
        
        setIsSaving(true);
        await onSave(assignmentsToSave);
        resetForm();
    };

    const inputStyle = "mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm";

    return (
        <Modal isOpen={isOpen} onClose={handleCancel} title="Affecter du Stock au Service">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="reason_assign" className="block text-sm font-medium text-gray-700">Raison de l'affectation</label>
                    <input type="text" id="reason_assign" value={reason} onChange={e => setReason(e.target.value)} className={inputStyle} />
                </div>
                <div className="border-t pt-4">
                     <label htmlFor="category_filter_assign" className="block text-sm font-medium text-gray-700">Filtrer par catégorie</label>
                     <select id="category_filter_assign" value={categoryId} onChange={e => setCategoryId(e.target.value)} className={inputStyle}>
                        <option value="">-- Toutes les catégories --</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                <div className="max-h-64 overflow-y-auto border rounded-md p-2 bg-gray-50">
                    <table className="min-w-full text-sm">
                        <thead className="sticky top-0 bg-gray-100 z-10">
                             <tr>
                                <th className="py-2 px-2 text-left font-semibold text-gray-600">Produit</th>
                                <th className="py-2 px-2 text-right font-semibold text-gray-600 w-24">Dispo.</th>
                                <th className="py-2 px-2 text-right font-semibold text-gray-600 w-28">Quantité à Affecter</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.map(product => {
                                const available = unassignedQuantities.get(product.id) || 0;
                                const isDisabled = available === 0;
                                return (
                                <tr key={product.id} className={`border-b ${isDisabled ? 'opacity-50' : ''}`}>
                                    <td className="py-2 px-2">
                                        <p className="font-medium text-gray-800">{product.name}</p>
                                        <p className="text-xs text-gray-500">{product.sku}</p>
                                    </td>
                                    <td className="py-2 px-2 text-right text-gray-600 font-medium">{available}</td>
                                    <td className="py-2 px-2 text-right">
                                        <input
                                            type="number"
                                            min="0"
                                            max={available}
                                            disabled={isDisabled}
                                            value={quantities[product.id] || ''}
                                            onChange={e => handleQuantityChange(product.id, e.target.value)}
                                            className="w-24 text-right rounded-md border-gray-500 bg-gray-600 text-white shadow-sm focus:border-blue-400 focus:ring-blue-400 sm:text-sm disabled:bg-gray-800"
                                            placeholder="0"
                                        />
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                </div>
                <div className="pt-4 flex justify-end space-x-2">
                    <button type="button" onClick={handleCancel} disabled={isSaving} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50">Annuler</button>
                    <button type="submit" disabled={isSaving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed">
                        {isSaving ? "Enregistrement..." : "Valider l'Affectation"}
                    </button>
                </div>
            </form>
        </Modal>
    );
};

export default AssignStockModal;
