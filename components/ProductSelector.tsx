/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
// FIX: Corrected import path for geminiService.
import { api } from '../services/geminiService';
import type { Product, Category, Supplier, Service, ProductFilter, StockMovement, ServiceStock, User } from '../types';
import { PlusIcon, TrashIcon, ArrowUpOnSquareIcon, ArrowDownOnSquareIcon, ChevronDownIcon } from './icons';
import Modal from './AddProductModal';
import ProductDetailModal from './ObjectCard';
import FilterPanel from './FilterPanel';
import QuickStockEntryModal from './QuickStockEntryModal';
import { useToast } from './ToolOptions';

type View = 'dashboard' | 'products' | 'movements' | 'suppliers' | 'categories' | 'services' | 'serviceDetail' | 'users' | 'audit' | 'roles';

// --- Helper Components ---
const StockStatusBadge: React.FC<{ totalQuantity: number; unassignedQuantity: number; lowStockThreshold: number }> = ({ totalQuantity, unassignedQuantity, lowStockThreshold }) => {
    if (totalQuantity === 0) {
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800" title="Stock total épuisé">En rupture</span>;
    }
    if (unassignedQuantity <= lowStockThreshold && unassignedQuantity > 0) {
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800" title={`Le stock disponible pour affectation est bas (${unassignedQuantity})`}>Disponible bas</span>;
    }
    if (unassignedQuantity <= 0) {
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-indigo-100 text-indigo-800" title="Tout le stock est affecté, aucun disponible pour de nouvelles affectations">Tout affecté</span>;
    }
    if (totalQuantity <= lowStockThreshold) {
        return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800" title={`Le stock total est bas (${totalQuantity})`}>Stock total bas</span>;
    }
    return <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800" title="Stock disponible et suffisant">En stock</span>;
};

const Dropdown: React.FC<{ buttonContent: React.ReactNode, children: React.ReactNode }> = ({ buttonContent, children }) => {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [ref]);

    return (
        <div className="relative inline-block text-left" ref={ref}>
            <button onClick={() => setIsOpen(!isOpen)} className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100">
                {buttonContent}
                <ChevronDownIcon className="w-4 h-4 ml-2" />
            </button>
            {isOpen && (
                <div className="origin-top-right absolute right-0 mt-2 w-56 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                    <div className="py-1" role="menu" aria-orientation="vertical">
                        {children}
                    </div>
                </div>
            )}
        </div>
    );
};

const ProductForm: React.FC<{
    product?: Product | null;
    categories: Category[];
    suppliers: Supplier[];
    onSave: (productData: Omit<Product, 'id'> | Product) => void;
    onCancel: () => void;
}> = ({ product, categories, suppliers, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
        name: product?.name || '',
        sku: product?.sku || '',
        description: product?.description || '',
        quantity: product?.quantity || 0,
        lowStockThreshold: product?.lowStockThreshold || 5,
        purchasePrice: product?.purchasePrice || 0,
        categoryId: product?.categoryId || '',
        supplierId: product?.supplierId || '',
        characteristics: product?.characteristics || [{ key: '', value: '' }],
    });
    const [isGenerating, setIsGenerating] = useState(false);
    const { addToast } = useToast();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'quantity' || name === 'lowStockThreshold' || name === 'purchasePrice' ? Number(value) : value }));
    };

    const handleCharChange = (index: number, field: 'key' | 'value', value: string) => {
        const newChars = [...formData.characteristics];
        newChars[index][field] = value;
        setFormData(prev => ({ ...prev, characteristics: newChars }));
    };

    const addChar = () => {
        setFormData(prev => ({ ...prev, characteristics: [...prev.characteristics, { key: '', value: '' }] }));
    };

    const removeChar = (index: number) => {
        const newChars = formData.characteristics.filter((_, i) => i !== index);
        setFormData(prev => ({ ...prev, characteristics: newChars }));
    };

    const handleGenerateDescription = async () => {
        if (!formData.name) {
            addToast({ type: 'info', message: "Veuillez d'abord entrer un nom de produit." });
            return;
        }
        setIsGenerating(true);
        try {
            const description = await api.generateDescriptionForProduct(formData.name, formData.sku, formData.characteristics.filter(c => c.key && c.value));
            setFormData(prev => ({ ...prev, description }));
            addToast({ type: 'success', message: 'Description générée avec succès.' });
        } catch (error) {
            addToast({ type: 'error', message: "Erreur lors de la génération de la description."});
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const finalData = {
            ...formData,
            characteristics: formData.characteristics.filter(c => c.key && c.value),
        };
        const productData = product ? { ...finalData, id: product.id } : finalData;
        onSave(productData);
    };

    const inputStyle = "mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm";

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-gray-700">Nom du produit</label><input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputStyle} /></div>
                <div><label className="block text-sm font-medium text-gray-700">SKU</label><input type="text" name="sku" value={formData.sku} onChange={handleChange} required className={inputStyle} /></div>
            </div>
             <div>
                <div className="flex justify-between items-center">
                    <label className="block text-sm font-medium text-gray-700">Description</label>
                    <button type="button" onClick={handleGenerateDescription} disabled={isGenerating} className="text-xs font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50 disabled:cursor-not-allowed">
                        {isGenerating ? 'Génération...' : "Générer avec l'IA ✨"}
                    </button>
                </div>
                <textarea name="description" value={formData.description} onChange={handleChange} rows={3} className={inputStyle} placeholder="Description courte du produit..."></textarea>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div><label className="block text-sm font-medium text-gray-700">Quantité Initiale</label><input type="number" name="quantity" value={formData.quantity} onChange={handleChange} required min="0" className={inputStyle} readOnly={!!product} /></div>
                <div><label className="block text-sm font-medium text-gray-700">Seuil d'alerte</label><input type="number" name="lowStockThreshold" value={formData.lowStockThreshold} onChange={handleChange} required min="0" className={inputStyle} /></div>
                <div><label className="block text-sm font-medium text-gray-700">Prix d'achat (XAF)</label><input type="number" name="purchasePrice" value={formData.purchasePrice} onChange={handleChange} required min="0" className={inputStyle} /></div>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div><label className="block text-sm font-medium text-gray-700">Catégorie</label><select name="categoryId" value={formData.categoryId} onChange={handleChange} required className={inputStyle}><option value="" disabled>Choisir...</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
                <div><label className="block text-sm font-medium text-gray-700">Fournisseur</label><select name="supplierId" value={formData.supplierId} onChange={handleChange} required className={inputStyle}><option value="" disabled>Choisir...</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Caractéristiques</label>
                {formData.characteristics.map((char, index) => (
                    <div key={index} className="flex items-center space-x-2 mb-2">
                        <input type="text" placeholder="Caractéristique" value={char.key} onChange={(e) => handleCharChange(index, 'key', e.target.value)} className={inputStyle} />
                        <input type="text" placeholder="Valeur" value={char.value} onChange={(e) => handleCharChange(index, 'value', e.target.value)} className={inputStyle} />
                        <button type="button" onClick={() => removeChar(index)} className="text-red-500 hover:text-red-700 p-2"><TrashIcon className="w-5 h-5"/></button>
                    </div>
                ))}
                <button type="button" onClick={addChar} className="text-sm text-blue-600 hover:text-blue-800">+ Ajouter une caractéristique</button>
            </div>
            <div className="pt-4 flex justify-end space-x-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">Enregistrer</button>
            </div>
        </form>
    );
};

const ImportChoiceModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onImportFile: () => void;
    onQuickEntry: () => void;
}> = ({ isOpen, onClose, onImportFile, onQuickEntry }) => (
    <Modal isOpen={isOpen} onClose={onClose} title="Choisir une méthode d'importation">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button onClick={onImportFile} className="flex flex-col items-center justify-center p-6 bg-gray-50 hover:bg-blue-100 rounded-lg border-2 border-dashed border-gray-300 hover:border-blue-400 transition-colors">
                <ArrowUpOnSquareIcon className="w-10 h-10 text-blue-500 mb-2" />
                <span className="font-semibold text-gray-700">Importer via Fichier</span>
                <span className="text-xs text-gray-500 text-center mt-1">Idéal pour ajouter de nouveaux produits en masse.</span>
            </button>
            <button onClick={onQuickEntry} className="flex flex-col items-center justify-center p-6 bg-gray-50 hover:bg-green-100 rounded-lg border-2 border-dashed border-gray-300 hover:border-green-400 transition-colors">
                 <PlusIcon className="w-10 h-10 text-green-500 mb-2" />
                <span className="font-semibold text-gray-700">Ajouter du Stock</span>
                <span className="text-xs text-gray-500 text-center mt-1">Pour réapprovisionner rapidement des produits existants.</span>
            </button>
        </div>
    </Modal>
);


// --- Main Page Component ---
const ProductsPage: React.FC<{
    filter: ProductFilter | null;
    onNavigate: (view: View, filter?: ProductFilter) => void;
    currentUser: User;
}> = ({ filter, onNavigate, currentUser }) => {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [services, setServices] = useState<Service[]>([]);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [serviceStocks, setServiceStocks] = useState<ServiceStock[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Product | null>(null);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
    const [filters, setFilters] = useState<ProductFilter>({ ...filter });
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [isImportChoiceModalOpen, setIsImportChoiceModalOpen] = useState(false);
    const [isQuickStockModalOpen, setIsQuickStockModalOpen] = useState(false);
    const { addToast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const canManage = useMemo(() => currentUser.permissions?.includes('MANAGE_INVENTORY'), [currentUser.permissions]);
    const canView = useMemo(() => currentUser.permissions?.includes('MANAGE_INVENTORY') || currentUser.permissions?.includes('VIEW_INVENTORY'), [currentUser.permissions]);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [prodData, catData, supData, servData, movData, ssData] = await Promise.all([
                api.getProducts(), api.getCategories(), api.getSuppliers(), 
                api.getServices(), api.getStockMovements(), api.getServiceStocks()
            ]);
            setProducts(prodData); setCategories(catData); setSuppliers(supData);
            setServices(servData); setMovements(movData); setServiceStocks(ssData);
        } catch (error) {
            addToast({ type: 'error', message: "Erreur lors du chargement des données." });
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    useEffect(() => { 
        if(canView) fetchData(); 
        else setLoading(false);
    }, [fetchData, canView]);
    
    useEffect(() => { setFilters({ ...filter }); }, [filter]);

    const { assignedQuantities, unassignedQuantities } = useMemo(() => {
        const assignedMap = new Map<string, number>();
        serviceStocks.forEach(ss => {
            assignedMap.set(ss.productId, (assignedMap.get(ss.productId) || 0) + ss.quantity);
        });
        const unassignedMap = new Map<string, number>();
        products.forEach(p => {
            const assigned = assignedMap.get(p.id) || 0;
            unassignedMap.set(p.id, p.quantity - assigned);
        });
        return { assignedQuantities: assignedMap, unassignedQuantities: unassignedMap };
    }, [products, serviceStocks]);

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const searchTermLower = filters.searchTerm?.toLowerCase() || '';
            const unassigned = unassignedQuantities.get(p.id) || 0;
            const statusMatch = !filters.status ||
                (filters.status === 'in_stock' && p.quantity > p.lowStockThreshold) ||
                (filters.status === 'low_stock' && p.quantity > 0 && p.quantity <= p.lowStockThreshold) ||
                (filters.status === 'out_of_stock' && p.quantity === 0) ||
                (filters.status === 'low_unassigned_stock' && unassigned > 0 && unassigned <= p.lowStockThreshold);

            return statusMatch &&
                   (!filters.categoryId || p.categoryId === filters.categoryId) &&
                   (!filters.supplierId || p.supplierId === filters.supplierId) &&
                   (!filters.searchTerm || p.name.toLowerCase().includes(searchTermLower) || p.sku.toLowerCase().includes(searchTermLower));
        });
    }, [products, filters, unassignedQuantities]);

    const handleOpenFormModal = (product: Product | null = null) => {
        setEditingProduct(product); setIsFormModalOpen(true);
    };
    const handleCloseFormModal = () => {
        setIsFormModalOpen(false); setEditingProduct(null);
    };

    const handleSaveProduct = async (productData: Omit<Product, 'id'> | Product) => {
        const isEditing = 'id' in productData;
        try {
            if (isEditing) await api.updateProduct(productData);
            else await api.addProduct(productData);
            addToast({ type: 'success', message: `Produit ${isEditing ? 'mis à jour' : 'ajouté'} avec succès.` });
            await fetchData();
        } catch (error) {
            addToast({ type: 'error', message: 'Erreur lors de la sauvegarde du produit.' });
        } finally {
            handleCloseFormModal();
        }
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSelectedProductIds(e.target.checked ? filteredProducts.map(p => p.id) : []);
    };
    const handleSelectOne = (id: string) => {
        setSelectedProductIds(prev => prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]);
    };
    
    const handleDeleteSelected = () => {
        if (selectedProductIds.length > 0) setIsDeleteConfirmOpen(true);
    };

    const confirmDeleteSelected = async () => {
        try {
            await api.deleteMultipleProducts(selectedProductIds);
            addToast({ type: 'success', message: `${selectedProductIds.length} produit(s) supprimé(s).` });
            setSelectedProductIds([]);
            await fetchData();
        } catch (error) {
            addToast({ type: 'error', message: 'Erreur lors de la suppression.' });
        } finally {
            setIsDeleteConfirmOpen(false);
        }
    };

    const handleImportClick = () => {
        fileInputRef.current?.click(); setIsImportChoiceModalOpen(false);
    };
    const handleOpenQuickEntry = () => {
        setIsQuickStockModalOpen(true); setIsImportChoiceModalOpen(false);
    };
    
    const handleSaveQuickStockEntry = async (movements: Omit<StockMovement, 'id' | 'timestamp'>[]) => {
        try {
            await api.addMultipleStockMovements(movements);
            addToast({ type: 'success', message: `${movements.length} entrée(s) de stock enregistrée(s).` });
            await fetchData();
            setIsQuickStockModalOpen(false);
        } catch (error) {
             addToast({ type: 'error', message: "Erreur d'enregistrement." });
        }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = e.target?.result;
                const workbook = (window as any).XLSX.read(data, { type: 'binary' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const json = (window as any).XLSX.utils.sheet_to_json(worksheet);
                if (!json || json.length === 0) throw new Error("Fichier vide ou mal formaté.");
                const productsToAdd: Omit<Product, 'id'>[] = []; const productsToUpdate: Product[] = []; const warnings: string[] = [];
                const existingProductsBySku = new Map(products.map(p => [p.sku.toLowerCase(), p]));
                json.forEach((row: any, index: number) => {
                    const sku = row['SKU']?.toString().trim(); const name = row['Nom']?.toString().trim();
                    if (!name || !sku) { warnings.push(`Ligne ${index + 2}: Nom ou SKU manquant.`); return; }
                    const existingProduct = existingProductsBySku.get(sku.toLowerCase());
                    const category = categories.find(c => c.name.toLowerCase() === (row['Catégorie'] || '').toLowerCase());
                    const supplier = suppliers.find(s => s.name.toLowerCase() === (row['Fournisseur'] || '').toLowerCase());
                    const quantity = Number(row['Quantité']);
                    if (isNaN(quantity)) { warnings.push(`Ligne ${index + 2} (${name}): Quantité invalide.`); return; }
                    if (existingProduct) {
                        productsToUpdate.push({
                            ...existingProduct, name: name || existingProduct.name, quantity: existingProduct.quantity + quantity,
                            lowStockThreshold: Number.isFinite(row['Seuil Alerte']) ? Number(row['Seuil Alerte']) : existingProduct.lowStockThreshold,
                            purchasePrice: Number.isFinite(row['Prix Achat']) ? Number(row['Prix Achat']) : existingProduct.purchasePrice,
                            categoryId: category?.id || existingProduct.categoryId, supplierId: supplier?.id || existingProduct.supplierId,
                        });
                    } else {
                         if (!category || !supplier) { warnings.push(`Ligne ${index + 2} (${name}): Catégorie/Fournisseur invalide.`); return; }
                        productsToAdd.push({
                            name, sku, quantity, characteristics: [], lowStockThreshold: Number(row['Seuil Alerte']) || 5,
                            purchasePrice: Number(row['Prix Achat']) || 0, categoryId: category.id, supplierId: supplier.id,
                        });
                    }
                });
                if(warnings.length > 0) addToast({ type: 'info', message: `Importation avec ${warnings.length} avertissement(s).` });
                const updatePromise = productsToUpdate.length > 0 ? api.updateMultipleProducts(productsToUpdate) : Promise.resolve();
                const addPromise = productsToAdd.length > 0 ? api.addMultipleProducts(productsToAdd) : Promise.resolve();
                await Promise.all([updatePromise, addPromise]);
                const messages = [];
                if (productsToUpdate.length > 0) messages.push(`${productsToUpdate.length} produit(s) mis à jour`);
                if (productsToAdd.length > 0) messages.push(`${productsToAdd.length} produit(s) ajouté(s)`);
                if (messages.length > 0) { addToast({ type: 'success', message: `${messages.join(' et ')}.` }); await fetchData(); }
                 else if (warnings.length === 0) addToast({ type: 'info', message: "Aucune nouvelle donnée trouvée." });
            } catch (error) { addToast({ type: 'error', message: (error as Error).message || "Erreur d'importation." }); }
            finally { if(fileInputRef.current) fileInputRef.current.value = ""; }
        };
        reader.readAsBinaryString(file);
    };

    const handleExport = (format: 'csv' | 'xlsx', selectionOnly: boolean) => {
        const dataToExport = selectionOnly ? products.filter(p => selectedProductIds.includes(p.id)) : products;
        if (dataToExport.length === 0) { addToast({ type: 'info', message: 'Aucun produit à exporter.' }); return; }
        const data = dataToExport.map(p => ({
            "Nom": p.name, "SKU": p.sku, "Quantité": p.quantity, "Seuil Alerte": p.lowStockThreshold, "Prix Achat": p.purchasePrice,
            "Catégorie": getCategoryName(p.categoryId), "Fournisseur": getSupplierName(p.supplierId),
            "Caractéristiques": p.characteristics.map(c => `${c.key}:${c.value}`).join('; ')
        }));
        const worksheet = (window as any).XLSX.utils.json_to_sheet(data);
        const workbook = (window as any).XLSX.utils.book_new();
        (window as any).XLSX.utils.book_append_sheet(workbook, worksheet, "Produits");
        (window as any).XLSX.writeFile(workbook, `export_produits_${new Date().toISOString().slice(0,10)}.${format}`);
    };

    const handleExportPdf = () => {
        const dataToExport = products.filter(p => selectedProductIds.includes(p.id));
        if (dataToExport.length === 0) { addToast({ type: 'info', message: 'Aucun produit sélectionné.' }); return; }
        const { jsPDF } = (window as any).jspdf;
        const doc = new jsPDF();
        doc.setFontSize(18); doc.text("Export des Produits Sélectionnés", 14, 22);
        doc.setFontSize(11); doc.setTextColor(100); doc.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, 14, 30);
        const tableColumn = ["Nom", "SKU", "Qté", "Prix Achat", "Catégorie", "Caractéristiques"];
        const tableRows: any[][] = dataToExport.map(p => [
            p.name, p.sku, p.quantity, `${p.purchasePrice.toLocaleString('fr-CM')} XAF`,
            getCategoryName(p.categoryId), p.characteristics.map(c => `${c.key}: ${c.value}`).join('\n')
        ]);
        (doc as any).autoTable({
            head: [tableColumn], body: tableRows, startY: 35, theme: 'grid',
            styles: { cellPadding: 2, fontSize: 8, valign: 'middle' },
            headStyles: { fillColor: [41, 128, 185], textColor: 255, fontSize: 9 },
            alternateRowStyles: { fillColor: [245, 245, 245] },
        });
        doc.save(`export_produits_selection_${new Date().toISOString().slice(0, 10)}.pdf`);
    };

    const handleFilterChange = (filterKey: string, value: string) => setFilters(prev => ({ ...prev, [filterKey]: value }));
    const handleSearch = (term: string) => setFilters(prev => ({ ...prev, searchTerm: term }));
    const handleResetFilters = () => {
        setFilters({ categoryId: filter?.categoryId, categoryName: filter?.categoryName });
        onNavigate('products', { categoryId: filter?.categoryId, categoryName: filter?.categoryName });
    };

    const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'N/A';
    const getSupplierName = (id: string) => suppliers.find(s => s.id === id)?.name || 'N/A';
    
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
            <input type="file" ref={fileInputRef} className="hidden" accept=".csv, .xlsx" onChange={handleFileChange} />
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-semibold text-gray-800">{filters.categoryName ? `Catégorie: ${filters.categoryName}` : 'Tous les Produits'}</h1>
                <div className="flex space-x-2">
                    {canManage && <button onClick={() => setIsImportChoiceModalOpen(true)} className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100"><ArrowUpOnSquareIcon className="w-5 h-5 mr-2" /> Importer</button>}
                    {<Dropdown buttonContent={<><ArrowDownOnSquareIcon className="w-5 h-5 mr-2" /> Exporter</>}>
                        <a href="#" onClick={(e) => { e.preventDefault(); handleExport('xlsx', false); }} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Exporter tout (XLSX)</a>
                        {selectedProductIds.length > 0 && <>
                           <div className="border-t my-1"></div>
                           <a href="#" onClick={(e) => { e.preventDefault(); handleExportPdf(); }} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Exporter la sélection (PDF)</a>
                        </>}
                    </Dropdown>}
                    {canManage && <button onClick={() => handleOpenFormModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"><PlusIcon className="w-5 h-5 mr-2" /> Ajouter un produit</button>}
                </div>
            </div>

            <FilterPanel categories={categories} suppliers={suppliers} services={services} onFilterChange={handleFilterChange} onSearch={handleSearch} onReset={handleResetFilters} currentFilters={filters} />
            
            {selectedProductIds.length > 0 && canManage && (
                <div className="flex items-center justify-between p-3 mb-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <span className="text-sm font-medium text-blue-800">{selectedProductIds.length} produit(s) sélectionné(s)</span>
                    <button onClick={handleDeleteSelected} className="flex items-center px-3 py-1 text-sm text-red-600 bg-red-100 rounded-md hover:bg-red-200"><TrashIcon className="w-4 h-4 mr-2" /> Supprimer</button>
                </div>
            )}
            
            {loading ? <p className="text-center py-8 text-gray-500">Chargement...</p> : (
            <div className="overflow-x-auto bg-white rounded-lg shadow-md">
                <table className="min-w-full text-sm divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-4 py-3 text-left"><input type="checkbox" onChange={handleSelectAll} checked={filteredProducts.length > 0 && selectedProductIds.length === filteredProducts.length} /></th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Produit</th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Catégorie</th>
                            <th className="px-4 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Qté Totale</th>
                            <th className="px-4 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Qté Affectée</th>
                            <th className="px-4 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Qté Disponible</th>
                            <th className="px-4 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Statut</th>
                            {canManage && <th className="px-4 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Actions</th>}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredProducts.map(p => {
                            const unassigned = unassignedQuantities.get(p.id) ?? 0;
                            return (
                                <tr key={p.id}>
                                    <td className="px-4 py-4"><input type="checkbox" checked={selectedProductIds.includes(p.id)} onChange={() => handleSelectOne(p.id)} /></td>
                                    <td className="px-4 py-4 whitespace-nowrap"><div className="font-medium text-gray-900 cursor-pointer hover:text-blue-600" onClick={() => setSelectedProduct(p)}>{p.name}</div><div className="text-xs text-gray-500 mt-1 truncate max-w-xs">{p.sku}</div></td>
                                    <td className="px-4 py-4 whitespace-nowrap text-gray-500">{getCategoryName(p.categoryId)}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-right font-semibold text-gray-800">{p.quantity}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-right text-gray-500">{assignedQuantities.get(p.id) || 0}</td>
                                    <td className="px-4 py-4 whitespace-nowrap text-right font-bold text-blue-600">{unassigned}</td>
                                    <td className="px-4 py-4 whitespace-nowrap"><StockStatusBadge totalQuantity={p.quantity} unassignedQuantity={unassigned} lowStockThreshold={p.lowStockThreshold}/></td>
                                    {canManage && <td className="px-4 py-4 whitespace-nowrap text-right font-medium"><button onClick={() => handleOpenFormModal(p)} className="text-blue-600 hover:text-blue-900">Modifier</button></td>}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                 {filteredProducts.length === 0 && <p className="text-center py-8 text-gray-500">Aucun produit trouvé.</p>}
            </div>
            )}
            
            {canManage && <Modal isOpen={isFormModalOpen} onClose={handleCloseFormModal} title={editingProduct ? 'Modifier le Produit' : 'Ajouter un Produit'}><ProductForm product={editingProduct} categories={categories} suppliers={suppliers} onSave={handleSaveProduct} onCancel={handleCloseFormModal} /></Modal>}
            <ProductDetailModal product={selectedProduct} categoryName={selectedProduct ? getCategoryName(selectedProduct.categoryId) : ''} supplierName={selectedProduct ? getSupplierName(selectedProduct.supplierId) : ''} movements={movements} services={services} serviceStocks={serviceStocks} onClose={() => setSelectedProduct(null)} onEdit={(p) => {setSelectedProduct(null); if (canManage) handleOpenFormModal(p);}} />
            {canManage && <Modal isOpen={isDeleteConfirmOpen} onClose={() => setIsDeleteConfirmOpen(false)} title="Confirmation de suppression"><p className="text-gray-600">Êtes-vous sûr de vouloir supprimer les {selectedProductIds.length} produits sélectionnés ?</p><div className="flex justify-end space-x-2 mt-6"><button onClick={() => setIsDeleteConfirmOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button><button onClick={confirmDeleteSelected} className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700">Confirmer</button></div></Modal>}
            {canManage && <><ImportChoiceModal isOpen={isImportChoiceModalOpen} onClose={() => setIsImportChoiceModalOpen(false)} onImportFile={handleImportClick} onQuickEntry={handleOpenQuickEntry}/><QuickStockEntryModal isOpen={isQuickStockModalOpen} onClose={() => setIsQuickStockModalOpen(false)} onSave={handleSaveQuickStockEntry} products={products} categories={categories} suppliers={suppliers}/></>}
        </div>
    );
};

export default ProductsPage;