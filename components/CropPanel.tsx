/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, useEffect, useCallback } from 'react';
// FIX: Corrected import path for geminiService.
import { api } from '../services/geminiService';
import type { User, Role } from '../types';
import { PlusIcon } from './icons';
import Modal from './AddProductModal';
import { useToast } from './ToolOptions';

const UserForm: React.FC<{
    user?: Omit<User, 'password'> | null;
    roles: Role[];
    onSave: (userData: any) => void;
    onCancel: () => void;
    addToast: (toast: { type: 'success' | 'error' | 'info', message: string }) => void;
}> = ({ user, roles, onSave, onCancel, addToast }) => {
    const [formData, setFormData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        password: '',
        roleId: user?.roleId || '',
    });
    const [passwordConfirm, setPasswordConfirm] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (formData.password && formData.password !== passwordConfirm) {
            addToast({ type: 'error', message: 'Les mots de passe ne correspondent pas.' });
            return;
        }

        if (user) {
            const payload: any = { id: user.id, name: formData.name, email: formData.email, roleId: formData.roleId, status: user.status };
            if (formData.password) {
                payload.password = formData.password;
            }
            onSave(payload);
        } else {
            onSave({ name: formData.name, email: formData.email, password: formData.password, roleId: formData.roleId, status: 'active' });
        }
    };

    const inputStyle = "mt-1 block w-full rounded-md border-gray-600 bg-gray-700 text-white shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm";
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div><label className="block text-sm font-medium text-gray-700">Nom complet</label><input type="text" name="name" value={formData.name} onChange={handleChange} required className={inputStyle} /></div>
            <div><label className="block text-sm font-medium text-gray-700">Email</label><input type="email" name="email" value={formData.email} onChange={handleChange} required className={inputStyle} /></div>
            
            {user ? (
                <>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Nouveau mot de passe</label>
                        <input type="password" name="password" value={formData.password} onChange={handleChange} minLength={6} placeholder="Laisser vide pour ne pas changer" className={inputStyle} />
                    </div>
                    {formData.password && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Confirmer le mot de passe</label>
                            <input type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} required minLength={6} className={inputStyle} />
                        </div>
                    )}
                </>
            ) : (
                <>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Mot de passe</label>
                        <input type="password" name="password" value={formData.password} onChange={handleChange} required minLength={6} className={inputStyle} />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700">Confirmer le mot de passe</label>
                        <input type="password" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} required minLength={6} className={inputStyle} />
                    </div>
                </>
            )}

            <div><label className="block text-sm font-medium text-gray-700">Rôle</label><select name="roleId" value={formData.roleId} onChange={handleChange} required className={inputStyle}><option value="" disabled>-- Choisir un rôle --</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select></div>
            <div className="pt-4 flex justify-end space-x-2">
                <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700">Enregistrer</button>
            </div>
        </form>
    );
};


const UserManagementPage: React.FC<{currentUser: User}> = ({currentUser}) => {
    const [users, setUsers] = useState<User[]>([]);
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [userToModify, setUserToModify] = useState<{user: User, action: 'delete' | 'toggleStatus'} | null>(null);
    const { addToast } = useToast();
    
    const canManage = currentUser.permissions?.includes('MANAGE_USERS_AND_ROLES');

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [usersData, rolesData] = await Promise.all([api.getUsers(), api.getRoles()]);
            setUsers(usersData);
            setRoles(rolesData);
        } catch (error) {
            addToast({ type: 'error', message: "Impossible de charger les données." });
        } finally {
            setLoading(false);
        }
    }, [addToast]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleOpenModal = (user: User | null = null) => {
        setEditingUser(user);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingUser(null);
        setUserToModify(null);
    };

    const handleSaveUser = async (userData: any) => {
        const isEditing = 'id' in userData;
        try {
            if (isEditing) {
                await api.updateUser(userData);
            } else {
                await api.addUser(userData);
            }
            addToast({ type: 'success', message: `Utilisateur ${isEditing ? 'mis à jour' : 'ajouté'} avec succès.` });
            await fetchData();
        } catch (error) {
            addToast({ type: 'error', message: (error as Error).message || 'Erreur lors de la sauvegarde.' });
        } finally {
            handleCloseModal();
        }
    };
    
    const handleModificationRequest = (user: User, action: 'delete' | 'toggleStatus') => {
        if (user.id === currentUser.id) {
            addToast({ type: 'error', message: 'Vous ne pouvez pas modifier votre propre compte.' });
            return;
        }
        setUserToModify({ user, action });
    };

    const confirmModification = async () => {
       if (!userToModify) return;
       const { user, action } = userToModify;
        try {
            if (action === 'delete') {
                await api.deleteUser(user.id);
                addToast({ type: 'success', message: 'Utilisateur supprimé avec succès.' });
            } else if (action === 'toggleStatus') {
                const newStatus = user.status === 'active' ? 'disabled' : 'active';
                await api.updateUserStatus(user.id, newStatus);
                 addToast({ type: 'success', message: `Statut de l'utilisateur mis à jour.` });
            }
            await fetchData();
        } catch(error) {
            addToast({ type: 'error', message: `Erreur lors de l'opération.` });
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

    const getModalInfo = () => {
        if (!userToModify) return { title: '', message: '', confirmText: '', confirmColor: ''};
        const { user, action } = userToModify;
        if (action === 'delete') {
            return {
                title: 'Confirmation de suppression',
                message: `Êtes-vous sûr de vouloir supprimer l'utilisateur "${user.name}" ?`,
                confirmText: 'Confirmer la suppression',
                confirmColor: 'bg-red-600 hover:bg-red-700'
            };
        }
        const newStatusText = user.status === 'active' ? 'désactiver' : 'activer';
        return {
            title: `Confirmation de ${newStatusText}`,
            message: `Êtes-vous sûr de vouloir ${newStatusText} l'utilisateur "${user.name}" ?`,
            confirmText: `Confirmer`,
            confirmColor: 'bg-yellow-600 hover:bg-yellow-700'
        }
    };
    const modalInfo = getModalInfo();

    return (
        <div className="fade-in">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-semibold text-gray-800">Utilisateurs</h1>
                <button onClick={() => handleOpenModal()} className="flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                    <PlusIcon className="w-5 h-5 inline mr-2" />
                    Ajouter un utilisateur
                </button>
            </div>
            
            <div className="overflow-x-auto bg-white rounded-lg shadow-md">
                <table className="min-w-full text-sm divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Nom</th>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Rôle</th>
                            <th className="px-6 py-3 text-left font-semibold text-gray-600 uppercase tracking-wider">Statut</th>
                            <th className="px-6 py-3 text-right font-semibold text-gray-600 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading ? (
                            <tr><td colSpan={5} className="text-center py-8 text-gray-500">Chargement...</td></tr>
                        ) : users.map(user => (
                            <tr key={user.id}>
                                <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{user.name}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500">{user.email}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-gray-500">{user.role?.name || 'N/A'}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    {user.status === 'active' ?
                                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Actif</span> :
                                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">Désactivé</span>
                                    }
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right font-medium">
                                    <div className="space-x-4">
                                        <button onClick={() => handleModificationRequest(user, 'toggleStatus')} className="text-yellow-600 hover:text-yellow-900">{user.status === 'active' ? 'Désactiver' : 'Activer'}</button>
                                        <button onClick={() => handleOpenModal(user)} className="text-blue-600 hover:text-blue-900">Modifier</button>
                                        <button onClick={() => handleModificationRequest(user, 'delete')} className="text-red-600 hover:text-red-900">Supprimer</button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={editingUser ? 'Modifier l\'Utilisateur' : 'Ajouter un Utilisateur'}>
                <UserForm
                    user={editingUser}
                    roles={roles}
                    onSave={handleSaveUser}
                    onCancel={handleCloseModal}
                    addToast={addToast}
                />
            </Modal>
            
            <Modal isOpen={!!userToModify} onClose={handleCloseModal} title={modalInfo.title}>
                 <p className="text-gray-600">{modalInfo.message}</p>
                <div className="flex justify-end space-x-2 mt-6">
                    <button onClick={handleCloseModal} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50">Annuler</button>
                    <button onClick={confirmModification} className={`px-4 py-2 text-sm font-medium text-white border border-transparent rounded-md ${modalInfo.confirmColor}`}>{modalInfo.confirmText}</button>
                </div>
            </Modal>
        </div>
    );
};

export default UserManagementPage;