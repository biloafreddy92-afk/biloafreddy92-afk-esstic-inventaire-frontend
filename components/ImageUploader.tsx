/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useMemo, useEffect } from 'react';
import type { StockMovement, Product, Category } from '../types';

interface StockMovementFormProps {
    movementType: 'in' | 'out';
    products: Product[];
    categories: Category[];
    onSave: (movement: Omit<StockMovement, 'id' | 'timestamp'>) => void;
    onCancel: () => void;
    unassignedQuantities?: Map<string, number>;
    serviceId?: string;
}

const StockMovementForm: React.FC<StockMovementFormProps> = ({ movementType, products, categories, onSave, onCancel, unassignedQuantities, serviceId }) => {
    const [productId, setProductId] = useState<string>('');
    const [quantity, setQuantity] = useState<number>(1);
    const [reason, setReason] = useState<string>('');
    const [categoryId, setCategoryId] = useState<string>('');
    const inputStyle = "mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm";

    const filteredProducts = useMemo(() => {
        if (!categoryId) return products;
        return products.filter(p => p.categoryId === categoryId);
    }, [products, categoryId]);
    
    const isServiceEntry = movementType === 'in' && !!serviceId;

    const availableQuantityForEntry = useMemo(() => {
        if (isServiceEntry && unassignedQuantities && productId) {
            return unassignedQuantities.get(productId);
        }
        return undefined; // No limit for other cases
    }, [productId, isServiceEntry, unassignedQuantities]);

    useEffect(() => {
        if (!filteredProducts.find(p => p.id === productId)) {
            setProductId(filteredProducts[0]?.id || '');
        }
    }, [filteredProducts, productId]);

    useEffect(() => {
        setProductId(products[0]?.id || '');
    }, [products]);


    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!productId || quantity <= 0) {
            alert('Veuillez sélectionner un produit et entrer une quantité valide.');
            return;
        }
        if (isServiceEntry && availableQuantityForEntry !== undefined && quantity > availableQuantityForEntry) {
            alert(`La quantité à affecter ne peut pas dépasser le stock non affecté disponible (${availableQuantityForEntry}).`);
            return;
        }

        onSave({
            productId,
            type: movementType,
            quantity,
            reason: reason || (movementType === 'in' ? 'Affectation de stock' : 'Sortie')
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
             <div>
                <label htmlFor="categoryId" className="block text-sm font-medium text-gray-700">Filtrer par catégorie</label>
                <select 
                    id="categoryId"
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className={inputStyle}
                >
                    <option value="">Toutes les catégories</option>
                    {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
            </div>
            <div>
                <label htmlFor="productId" className="block text-sm font-medium text-gray-700">Produit</label>
                <select 
                    id="productId"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    required
                    className={inputStyle}
                >
                    <option value="" disabled>-- Choisir un produit --</option>
                    {filteredProducts.map(p => {
                        if (isServiceEntry) {
                            const unassigned = unassignedQuantities?.get(p.id);
                            const disabled = unassigned === undefined || unassigned <= 0;
                            const label = `${p.name} (${p.sku}) (Dispo: ${unassigned ?? 'N/A'})`;
                            return (<option key={p.id} value={p.id} disabled={disabled}>{label}</option>);
                        }
                         // Default behavior for other cases
                        return (<option key={p.id} value={p.id}>{p.name} ({p.sku})</option>);
                    })}
                </select>
            </div>
            <div>
                <label htmlFor="quantity" className="block text-sm font-medium text-gray-700">Quantité</label>
                <input 
                    type="number"
                    id="quantity"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value, 10))}
                    required
                    min="1"
                    max={availableQuantityForEntry}
                    className={inputStyle}
                />
                {isServiceEntry && availableQuantityForEntry !== undefined && (
                    <p className="text-xs text-gray-500 mt-1">
                        Stock non affecté disponible pour affectation : {availableQuantityForEntry}
                    </p>
                )}
            </div>
            <div>
                <label htmlFor="reason" className="block text-sm font-medium text-gray-700">Raison (optionnel)</label>
                <input 
                    type="text"
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={movementType === 'in' ? 'Ex: Affectation de stock' : 'Ex: Matériel utilisé'}
                    className={inputStyle}
                />
            </div>
            <div className="pt-4 flex justify-end space-x-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">Enregistrer le mouvement</button>
            </div>
        </form>
    );
};

export default StockMovementForm;