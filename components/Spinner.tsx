/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback, useMemo } from 'react';
// FIX: Corrected import path for geminiService.
import { api } from '../services/geminiService';
import type { Service, ProductFilter, ServiceStock, User } from '../types';
import { PlusIcon, BoxIcon } from './icons';
import Modal from './AddProductModal';
import { useToast } from './ToolOptions';

type View = 'dashboard' | 'products' | 'movements' | 'suppliers' | 'categories' | 'services' | 'serviceDetail' | 'users' | 'audit' | 'roles';

// Formulaire pour ajouter/modifier un service
const ServiceForm: React.FC<{
    service?: Service | null;
    onSave: (serviceData: Omit<Service, 'id'> | Service) => void;
    onCancel: () => void;
}> = ({ service, onSave, onCancel }) => {
    const [name, setName] = useState(service?.name || '');
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name) return;
        const serviceData = service ? { ...service, name } : { name };
        onSave(serviceData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom du service</label>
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

const ConfirmationModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
}> = ({ isOpen, onClose, onConfirm, title, message }) => {
    if (!isOpen) return null;
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title}>
            <p className="text-gray-600">{message}</p>
            <div className="flex justify-end space-x-2 mt-6">
                <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                <button onClick={onConfirm} className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700">Confirmer</button>
            </div>
        </Modal>
    );
};

const ServicesPage: React.FC<{ 
    onNavigate: (view: View, filter?: ProductFilter) => void; 
    currentUser: User;
}> = ({ onNavigate, currentUser }) => {
    const [services, setServices] = useState<Service[]>([]);
    const [serviceStocks, setServiceStocks] = useState<ServiceStock[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
    const { addToast } = useToast();

    const canManage = currentUser.permissions?.includes('MANAGE_INVENTORY');
    const canView = currentUser.permissions?.includes('MANAGE_INVENTORY') || currentUser.permissions?.includes('VIEW_INVENTORY');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [servicesData, serviceStocksData] = await Promise.all([api.getServices(), api.getServiceStocks()]);
            setServices(servicesData);
            setServiceStocks(serviceStocksData);
        } catch (error) {
            addToast({ type: 'error', message: 'Impossible de charger les données.' });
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
    
    const productCounts = useMemo(() => {
        return services.reduce((acc, service) => {
            acc[service.id] = serviceStocks.filter(ss => ss.serviceId === service.id).length;
            return acc;
        }, {} as Record<string, number>);
    }, [services, serviceStocks]);

    const handleOpenModal = (service: Service | null = null) => {
        setEditingService(service);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingService(null);
        setServiceToDelete(null);
    };

    const handleSaveService = async (serviceData: Omit<Service, 'id'> | Service) => {
        const isEditing = 'id' in serviceData;
        try {
            if (isEditing) {
                await api.updateService(serviceData);
            } else {
                await api.addService(serviceData);
            }
            addToast({ type: 'success', message: `Service ${isEditing ? 'mis à jour' : 'ajouté'} avec succès.` });
            await fetchData();
        } catch (error) {
            addToast({ type: 'error', message: 'Erreur lors de la sauvegarde du service.' });
        } finally {
            handleCloseModal();
        }
    };
    
    const handleDeleteRequest = (service: Service) => {
        setServiceToDelete(service);
    };

    const confirmDelete = async () => {
        if (!serviceToDelete) return;
        try {
            await api.deleteService(serviceToDelete.id);
            addToast({ type: 'success', message: 'Service supprimé avec succès.' });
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
                <h1 className="text-3xl font-semibold text-gray-800">Gérer les Services</h1>
                {canManage && (
                    <button onClick={() => handleOpenModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                        <PlusIcon className="w-5 h-5 mr-2" />
                        Ajouter un service
                    </button>
                )}
            </div>

            {loading ? (
                <p className="text-center py-8 text-gray-500">Chargement...</p>
            ) : (
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {services.map(service => (
                        <div key={service.id} className="bg-white rounded-lg shadow-md transition-shadow duration-300 hover:shadow-xl flex flex-col">
                            <div className="p-6 flex-grow cursor-pointer" onClick={() => onNavigate('serviceDetail', { serviceId: service.id, serviceName: service.name })}>
                                <h3 className="text-lg font-semibold text-gray-800">{service.name}</h3>
                                <div className="flex items-center text-sm text-gray-500 mt-2">
                                    <BoxIcon className="w-4 h-4 mr-2" />
                                    <span>{productCounts[service.id] || 0} produit(s)</span>
                                </div>
                            </div>
                            {canManage && (
                                <div className="px-6 py-3 bg-gray-50 border-t flex justify-end space-x-4">
                                    <button onClick={(e) => { e.stopPropagation(); handleOpenModal(service); }} className="text-sm font-medium text-blue-600 hover:text-blue-900">Modifier</button>
                                    <button onClick={(e) => { e.stopPropagation(); handleDeleteRequest(service); }} className="text-sm font-medium text-red-600 hover:text-red-900">Supprimer</button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
            
            {canManage && (
                <>
                    <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingService ? 'Modifier le Service' : 'Ajouter un Service'}>
                        <ServiceForm
                            service={editingService}
                            onSave={handleSaveService}
                            onCancel={handleCloseModal}
                        />
                    </Modal>
                    
                    <ConfirmationModal 
                        isOpen={!!serviceToDelete}
                        onClose={handleCloseModal}
                        onConfirm={confirmDelete}
                        title="Confirmation de suppression"
                        message={`Êtes-vous sûr de vouloir supprimer le service "${serviceToDelete?.name}" ?`}
                    />
                </>
            )}
        </div>
    );
};

export default ServicesPage;