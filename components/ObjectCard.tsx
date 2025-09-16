/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useMemo } from 'react';
import type { Product, StockMovement, Service, ServiceStock } from '../types';
import Modal from './AddProductModal';
import { PrinterIcon } from './icons';

interface ProductDetailModalProps {
    product: Product | null;
    categoryName: string;
    supplierName: string;
    movements: StockMovement[];
    services: Service[];
    serviceStocks: ServiceStock[];
    onClose: () => void;
    onEdit: (product: Product) => void;
}

const ProductDetailModal: React.FC<ProductDetailModalProps> = ({ product, categoryName, supplierName, movements, services, serviceStocks, onClose, onEdit }) => {
    if (!product) return null;

    const handleEditClick = () => {
        onClose(); 
        onEdit(product);
    };
    
    const recentMovements = useMemo(() => {
        if (!product) return [];
        return movements
            .filter(m => m.productId === product.id)
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, 5);
    }, [product, movements]);

    const productAssignments = useMemo(() => {
        if (!product) return [];
        return serviceStocks
            .filter(ss => ss.productId === product.id && ss.quantity > 0)
            .map(ss => {
                const service = services.find(s => s.id === ss.serviceId);
                return {
                    serviceName: service ? service.name : 'Service inconnu',
                    quantity: ss.quantity
                };
            });
    }, [product, serviceStocks, services]);

    const handlePrint = () => {
        if (!product) return;
        const { jsPDF } = (window as any).jspdf;
        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text(`Fiche Produit: ${product.name}`, 14, 22);
        
        doc.setFontSize(12);
        (doc as any).autoTable({
            startY: 30,
            head: [['SKU', 'Quantité Totale', "Prix d'Achat"]],
            body: [[
                product.sku,
                product.quantity,
                `${product.purchasePrice.toLocaleString('fr-CM')} XAF`
            ]],
            theme: 'grid',
        });
        
        let finalY = (doc as any).lastAutoTable.finalY;
        
        if (product.description) {
             doc.text("Description", 14, finalY + 15);
             const splitDescription = doc.splitTextToSize(product.description, 180);
             doc.text(splitDescription, 14, finalY + 22);
             finalY = finalY + 15 + (splitDescription.length * 5);
        }

        (doc as any).autoTable({
            startY: finalY + 10,
            head: [['Catégorie', 'Fournisseur']],
            body: [[ categoryName, supplierName ]],
            theme: 'grid',
        });
        
        finalY = (doc as any).lastAutoTable.finalY;

        if (productAssignments.length > 0) {
            doc.text("Affectation aux Services", 14, finalY + 15);
            (doc as any).autoTable({
                startY: finalY + 20,
                head: [['Service', 'Quantité']],
                body: productAssignments.map(a => [a.serviceName, a.quantity]),
                theme: 'grid',
            });
            finalY = (doc as any).lastAutoTable.finalY;
        }

        if (product.characteristics && product.characteristics.length > 0) {
            doc.text("Caractéristiques", 14, finalY + 15);
            (doc as any).autoTable({
                startY: finalY + 20,
                head: [['Caractéristique', 'Valeur']],
                body: product.characteristics.map(c => [c.key, c.value]),
                theme: 'grid',
            });
        }
        
        doc.save(`fiche_produit_${product.sku}.pdf`);
    };

    return (
        <Modal isOpen={!!product} onClose={onClose} title={product.name}>
            <div className="space-y-4 text-sm">
                <div className="grid grid-cols-3 gap-4">
                    <div>
                        <p className="font-semibold text-gray-600">SKU</p>
                        <p className="text-gray-800">{product.sku}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-600">Quantité Totale</p>
                        <p className="text-lg font-bold text-blue-600">{product.quantity}</p>
                    </div>
                     <div>
                        <p className="font-semibold text-gray-600">Seuil d'Alerte</p>
                        <p className="text-gray-800">{product.lowStockThreshold}</p>
                    </div>
                </div>
                 {product.description && (
                    <div className="border-t pt-4">
                        <p className="font-semibold text-gray-600">Description</p>
                        <p className="text-gray-800 italic">{product.description}</p>
                    </div>
                )}
                <div className="border-t pt-4 grid grid-cols-2 gap-4">
                    <div>
                        <p className="font-semibold text-gray-600">Prix d'Achat</p>
                        <p className="text-gray-800">{product.purchasePrice.toLocaleString('fr-CM')} XAF</p>
                    </div>
                </div>

                <div className="border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div>
                        <p className="font-semibold text-gray-600">Catégorie</p>
                        <p className="text-gray-800">{categoryName}</p>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-600">Fournisseur</p>
                        <p className="text-gray-800">{supplierName}</p>
                    </div>
                </div>
                
                 <div className="border-t pt-4">
                    <p className="font-semibold text-gray-600 mb-2">Affectation aux Services</p>
                    {productAssignments.length > 0 ? (
                        <ul className="space-y-1 list-disc list-inside bg-gray-50 p-3 rounded-md">
                            {productAssignments.map((assignment, index) => (
                                <li key={index}><span className="font-semibold">{assignment.serviceName}:</span> {assignment.quantity} unités</li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500 italic text-center py-2">Ce produit n'est affecté à aucun service.</p>
                    )}
                </div>

                {product.characteristics && product.characteristics.length > 0 && (
                     <div className="border-t pt-4">
                        <p className="font-semibold text-gray-600 mb-2">Caractéristiques</p>
                        <ul className="space-y-1 list-disc list-inside bg-gray-50 p-3 rounded-md">
                            {product.characteristics.map((char, index) => (
                                <li key={index}><span className="font-semibold">{char.key}:</span> {char.value}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <div className="border-t pt-4">
                    <p className="font-semibold text-gray-600 mb-2">Historique des Mouvements Récents</p>
                    {recentMovements.length > 0 ? (
                        <ul className="space-y-2 text-xs">
                            {recentMovements.map(mov => (
                                <li key={mov.id} className="flex justify-between items-center bg-gray-50 p-2 rounded">
                                    <div>
                                        <span className={`font-semibold ${mov.type === 'in' ? 'text-green-600' : 'text-red-600'}`}>
                                            {mov.type === 'in' ? 'Entrée' : 'Sortie'}
                                        </span>
                                        <span className="text-gray-500 ml-2">({mov.reason})</span>
                                    </div>
                                    <div className="text-right">
                                        <span className="font-bold">{mov.type === 'in' ? '+' : '-'}{mov.quantity}</span>
                                        <p className="text-gray-400">{new Date(mov.timestamp).toLocaleDateString('fr-FR')}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500 italic text-center py-2">Aucun mouvement récent pour ce produit.</p>
                    )}
                </div>
                
                <div className="pt-6 flex justify-end space-x-2">
                    <button onClick={handlePrint} className="flex items-center px-4 py-2 font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
                       <PrinterIcon className="w-5 h-5 mr-2" />
                       Imprimer
                    </button>
                    <button onClick={onClose} className="px-4 py-2 font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Fermer</button>
                    <button onClick={handleEditClick} className="px-4 py-2 font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">Modifier</button>
                </div>
            </div>
        </Modal>
    );
};

export default ProductDetailModal;