/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback } from 'react';
// FIX: Corrected import path for geminiService.
import { api } from '../services/geminiService';
import type { Category, ProductFilter, User } from '../types';
import { PlusIcon } from './icons';
import Modal from './AddProductModal';
import { useToast } from './ToolOptions';

type View = 'dashboard' | 'products' | 'movements' | 'suppliers' | 'categories' | 'services' | 'serviceDetail' | 'users' | 'audit' | 'roles';


const CategoryForm: React.FC<{
    category?: Category | null;
    onSave: (categoryData: Omit<Category, 'id'> | Category) => void;
    onCancel: () => void;
}> = ({ category, onSave, onCancel }) => {
    const [name, setName] = useState(category?.name || '');
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name) return;
        const categoryData = category ? { ...category, name } : { name };
        onSave(categoryData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom de la catégorie</label>
                <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
            </div>
            <div className="pt-4 flex justify-end space-x-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">Enregistrer</button>
            </div>
        </form>
    );
};

const CategoriesPage: React.FC<{ 
    onNavigate: (view: View, filter?: ProductFilter) => void; 
    currentUser: User;
}> = ({ onNavigate, currentUser }) => {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
    const { addToast } = useToast();

    const canManage = currentUser.permissions?.includes('MANAGE_INVENTORY');
    const canView = currentUser.permissions?.includes('MANAGE_INVENTORY') || currentUser.permissions?.includes('VIEW_INVENTORY');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const data = await api.getCategories();
            setCategories(data);
        } catch (error) {
            addToast({ type: 'error', message: 'Impossible de charger les catégories.' });
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    useEffect(() => {
        if (canView) {
            fetchData();
        } else {
            setLoading(false);
        }
    }, [fetchData, canView]);

    const handleOpenModal = (category: Category | null = null) => {
        setEditingCategory(category);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingCategory(null);
        setCategoryToDelete(null);
    };

    const handleSaveCategory = async (categoryData: Omit<Category, 'id'> | Category) => {
        const isEditing = 'id' in categoryData;
        try {
            if (isEditing) {
                await api.updateCategory(categoryData);
            } else {
                await api.addCategory(categoryData);
            }
            addToast({ type: 'success', message: `Catégorie ${isEditing ? 'mise à jour' : 'ajoutée'} avec succès.` });
            await fetchData();
        } catch (error) {
            addToast({ type: 'error', message: 'Erreur lors de la sauvegarde de la catégorie.' });
        } finally {
            handleCloseModal();
        }
    };
    
    const handleDeleteRequest = (category: Category) => {
        setCategoryToDelete(category);
    };

    const confirmDelete = async () => {
       if (!categoryToDelete) return;
        try {
            await api.deleteCategory(categoryToDelete.id);
            addToast({ type: 'success', message: 'Catégorie supprimée avec succès.' });
            await fetchData();
        } catch(error) {
            addToast({ type: 'error', message: (error as Error).message || 'Erreur lors de la suppression.' });
        } finally {
            handleCloseModal();
        }
    };
    
    if (!canView) {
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
                <h1 className="text-3xl font-semibold text-gray-800">Catégories de Produits</h1>
                {canManage && (
                    <button onClick={() => handleOpenModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                        <PlusIcon className="w-5 h-5 mr-2" />
                        Ajouter une catégorie
                    </button>
                )}
            </div>

            {loading ? (
                 <p className="text-center py-8 text-gray-500">Chargement...</p>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {categories.map(category => (
                        <div key={category.id} className="bg-white rounded-lg shadow-md transition-shadow duration-300 hover:shadow-xl flex flex-col">
                            <div className="p-6 flex-grow cursor-pointer" onClick={() => onNavigate('products', { categoryId: category.id, categoryName: category.name })}>
                                <h3 className="text-lg font-semibold text-gray-800">{category.name}</h3>
                            </div>
                            {canManage && (
                                <div className="px-6 py-3 bg-gray-50 border-t flex justify-end space-x-4">
                                    <button onClick={() => handleOpenModal(category)} className="text-sm font-medium text-blue-600 hover:text-blue-900">Modifier</button>
                                    <button onClick={() => handleDeleteRequest(category)} className="text-sm font-medium text-red-600 hover:text-red-900">Supprimer</button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {canManage && (
                <>
                    <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingCategory ? 'Modifier la Catégorie' : 'Ajouter une Catégorie'}>
                        <CategoryForm
                            category={editingCategory}
                            onSave={handleSaveCategory}
                            onCancel={handleCloseModal}
                        />
                    </Modal>
                    
                    <Modal isOpen={!!categoryToDelete} onClose={handleCloseModal} title="Confirmation de suppression">
                         <p className="text-gray-600">Êtes-vous sûr de vouloir supprimer la catégorie "{categoryToDelete?.name}" ?</p>
                        <div className="flex justify-end space-x-2 mt-6">
                            <button onClick={handleCloseModal} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                            <button onClick={confirmDelete} className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700">Confirmer</button>
                        </div>
                    </Modal>
                </>
            )}
        </div>
    );
};

export default CategoriesPage;