/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import type { Category, Supplier, Service } from '../types';
import { ChevronDownIcon } from './icons';

interface FilterPanelProps {
    categories: Category[];
    suppliers: Supplier[];
    services: Service[];
    onFilterChange: (filter: string, value: string) => void;
    onSearch: (term: string) => void;
    onReset: () => void;
    currentFilters: { [key: string]: string | undefined };
}

const FilterPanel: React.FC<FilterPanelProps> = ({ categories, suppliers, services, onFilterChange, onSearch, onReset, currentFilters }) => {
    return (
        <div className="p-4 bg-white rounded-lg shadow-md mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                {/* Search */}
                <div className="md:col-span-2 lg:col-span-2">
                    <label htmlFor="search" className="block text-sm font-medium text-gray-700">Rechercher</label>
                    <input
                        type="text"
                        id="search"
                        placeholder="Nom, SKU..."
                        value={currentFilters.searchTerm || ''}
                        onChange={(e) => onSearch(e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                </div>
                {/* Category Filter */}
                <div>
                    <label htmlFor="category" className="block text-sm font-medium text-gray-700">Catégorie</label>
                    <select
                        id="category"
                        value={currentFilters.categoryId || ''}
                        onChange={(e) => onFilterChange('categoryId', e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    >
                        <option value="">Toutes</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                 {/* Status Filter */}
                <div>
                    <label htmlFor="status" className="block text-sm font-medium text-gray-700">Statut</label>
                    <select
                        id="status"
                        value={currentFilters.status || ''}
                        onChange={(e) => onFilterChange('status', e.target.value)}
                        className="mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    >
                        <option value="">Tous</option>
                        <option value="in_stock">En stock</option>
                        <option value="low_stock">Stock bas (Total)</option>
                        <option value="low_unassigned_stock">Stock bas (Disponible)</option>
                        <option value="out_of_stock">En rupture</option>
                    </select>
                </div>
                {/* Reset Button */}
                <div>
                    <button
                        onClick={onReset}
                        className="w-full px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                    >
                        Réinitialiser
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FilterPanel;