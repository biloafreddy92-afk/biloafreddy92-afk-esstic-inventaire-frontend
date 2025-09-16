/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback } from 'react';
// FIX: Corrected import path for geminiService.
import { api, ALL_PERMISSIONS } from '../services/geminiService';
import type { User, Role, Permission } from '../types';
import { PlusIcon } from './icons';
import Modal from './AddProductModal';
import { useToast } from './ToolOptions';

const RoleForm: React.FC<{
    role?: Role | null;
    onSave: (roleData: Omit<Role, 'id'> | Role) => void;
    onCancel: () => void;
}> = ({ role, onSave, onCancel }) => {
    const [name, setName] = useState(role?.name || '');
    const [permissions, setPermissions] = useState<Permission[]>(role?.permissions || []);

    const handlePermissionChange = (permission: Permission, checked: boolean) => {
        if (checked) {
            setPermissions(prev => [...prev, permission]);
        } else {
            setPermissions(prev => prev.filter(p => p !== permission));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name) return;
        const roleData = role ? { ...role, name, permissions } : { name, permissions };
        onSave(roleData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">Nom du rôle</label>
                <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Permissions</label>
                <div className="mt-2 space-y-2 p-3 bg-gray-700 rounded-md">
                    {ALL_PERMISSIONS.map(p => (
                        <div key={p.id} className="flex items-center">
                            <input
                                id={`perm-${p.id}`}
                                type="checkbox"
                                checked={permissions.includes(p.id)}
                                onChange={(e) => handlePermissionChange(p.id, e.target.checked)}
                                className="h-4 w-4 rounded border-gray-500 bg-gray-800 text-blue-600 focus:ring-blue-500"
                            />
                            <label htmlFor={`perm-${p.id}`} className="ml-3 block text-sm text-gray-300">{p.description}</label>
                        </div>
                    ))}
                </div>
            </div>
            <div className="pt-4 flex justify-end space-x-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">Enregistrer</button>
            </div>
        </form>
    );
};

const RoleManagementPage: React.FC<{currentUser: User}> = ({currentUser}) => {
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
    const { addToast } = useToast();
    
    const canManage = currentUser.permissions?.includes('MANAGE_USERS_AND_ROLES');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const data = await api.getRoles();
            setRoles(data);
        } catch (error) {
            addToast({ type: 'error', message: "Impossible de charger les rôles." });
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = (role: Role | null = null) => {
        setEditingRole(role);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingRole(null);
        setRoleToDelete(null);
    };

    const handleSaveRole = async (roleData: Omit<Role, 'id'> | Role) => {
        const isEditing = 'id' in roleData;
        try {
            if (isEditing) {
                await api.updateRole(roleData);
            } else {
                await api.addRole(roleData);
            }
            addToast({ type: 'success', message: `Rôle ${isEditing ? 'mis à jour' : 'ajouté'} avec succès.` });
            await fetchData();
        } catch (error) {
            addToast({ type: 'error', message: 'Erreur lors de la sauvegarde.' });
        } finally {
            handleCloseModal();
        }
    };
    
    const handleDeleteRequest = (role: Role) => {
        setRoleToDelete(role);
    };

    const confirmDelete = async () => {
       if (!roleToDelete) return;
        try {
            await api.deleteRole(roleToDelete.id);
            addToast({ type: 'success', message: 'Rôle supprimé avec succès.' });
            await fetchData();
        } catch(error) {
            addToast({ type: 'error', message: (error as Error).message || 'Erreur lors de la suppression.' });
        } finally {
            handleCloseModal();
        }
    };
    
    if (!canManage) {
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
                <h1 className="text-3xl font-semibold text-gray-800">Gestion des Rôles</h1>
                <button onClick={() => handleOpenModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                    <PlusIcon className="w-5 h-5 inline mr-2" />
                    Ajouter un rôle
                </button>
            </div>
            
            <div className="overflow-x-auto bg-white rounded-lg shadow-md">
                <table className="min-w-full text-sm divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Nom du Rôle</th>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Permissions</th>
                            <th className="px-6 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={3} className="text-center py-8 text-gray-500">Chargement...</td></tr>
                        ) : roles.map(role => (
                            <tr key={role.id}>
                                <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{role.name}</td>
                                <td className="px-6 py-4 text-gray-500">
                                    <div className="flex flex-wrap gap-1">
                                    {role.permissions.map(p => {
                                        const permInfo = ALL_PERMISSIONS.find(ap => ap.id === p);
                                        return <span key={p} className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800" title={permInfo?.description}>{permInfo?.description || p}</span>
                                    })}
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                                    <div className="space-x-4">
                                        <button onClick={() => handleOpenModal(role)} className="text-blue-600 hover:text-blue-900">Modifier</button>
                                        <button onClick={() => handleDeleteRequest(role)} className="text-red-600 hover:text-red-900">Supprimer</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingRole ? 'Modifier le Rôle' : 'Ajouter un Rôle'}>
                <RoleForm
                    role={editingRole}
                    onSave={handleSaveRole}
                    onCancel={handleCloseModal}
                />
            </Modal>
            
            <Modal isOpen={!!roleToDelete} onClose={handleCloseModal} title="Confirmation de suppression">
                 <p className="text-gray-600">Êtes-vous sûr de vouloir supprimer le rôle "{roleToDelete?.name}" ?</p>
                <div className="flex justify-end space-x-2 mt-6">
                    <button onClick={handleCloseModal} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                    <button onClick={confirmDelete} className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700">Confirmer</button>
                </div>
            </Modal>
        </div>
    );
};

export default RoleManagementPage;