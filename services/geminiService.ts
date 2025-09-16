/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import type {
  User,
  Role,
  Permission,
  AuditLog,
  Category,
  Product,
  StockMovement,
  Service,
  ServiceStock,
  Supplier,
} from '../types';

// This is a mock API client. In a real application, this would make fetch
// requests to a backend server.

const API_BASE_URL = 'http://localhost:3000'; // Backend URL

let authToken: string | null = localStorage.getItem('authToken');

const getAuthHeaders = () => {
    if (!authToken) return { 'Content-Type': 'application/json' };
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
    };
};

const handleResponse = async (response: Response) => {
    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(errorData.message || 'An unknown error occurred');
    }
    if (response.status === 204) {
        return;
    }
    return response.json();
};


const apiRequest = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...options.headers,
        },
    });
    return handleResponse(response);
};

// Gemini AI client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const ALL_PERMISSIONS: { id: Permission; description: string }[] = [
    { id: 'MANAGE_USERS_AND_ROLES', description: 'Gérer les utilisateurs et les rôles' },
    { id: 'VIEW_AUDIT_LOG', description: 'Consulter le journal d\'audit' },
    { id: 'MANAGE_INVENTORY', description: 'Gérer l\'inventaire (ajouter, modifier, supprimer)' },
    { id: 'VIEW_INVENTORY', description: 'Consulter l\'inventaire' },
];

export const api = {
    // Auth
    login: async (email: string, password: string): Promise<User> => {
        const { access_token, user } = await apiRequest<{ access_token: string; user: User }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
        authToken = access_token;
        localStorage.setItem('authToken', authToken);
        // The backend should return the user object with permissions
        const profile = await api.getProfile();
        return profile;
    },

    logout: () => {
        authToken = null;
        localStorage.removeItem('authToken');
    },

    getProfile: (): Promise<User> => {
        return apiRequest<User>('/auth/profile');
    },

    // Users
    getUsers: (): Promise<User[]> => apiRequest<User[]>('/admin/users'),
    addUser: (userData: Omit<User, 'id'>): Promise<User> => apiRequest<User>('/admin/users', { method: 'POST', body: JSON.stringify(userData) }),
    updateUser: (userData: User): Promise<User> => apiRequest<User>(`/admin/users/${userData.id}`, { method: 'PATCH', body: JSON.stringify(userData) }),
    deleteUser: (userId: string): Promise<void> => apiRequest<void>(`/admin/users/${userId}`, { method: 'DELETE' }),
    updateUserStatus: (userId: string, status: 'active' | 'disabled'): Promise<User> => apiRequest<User>(`/admin/users/${userId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),


    // Roles
    getRoles: (): Promise<Role[]> => apiRequest<Role[]>('/admin/roles'),
    addRole: (roleData: Omit<Role, 'id'>): Promise<Role> => apiRequest<Role>('/admin/roles', { method: 'POST', body: JSON.stringify(roleData) }),
    updateRole: (roleData: Role): Promise<Role> => apiRequest<Role>(`/admin/roles/${roleData.id}`, { method: 'PATCH', body: JSON.stringify(roleData) }),
    deleteRole: (roleId: string): Promise<void> => apiRequest<void>(`/admin/roles/${roleId}`, { method: 'DELETE' }),

    // Audit Logs
    getAuditLogs: (): Promise<AuditLog[]> => apiRequest<AuditLog[]>('/audit'),

    // Products
    getProducts: (): Promise<Product[]> => apiRequest<Product[]>('/inventory/products'),
    addProduct: (productData: Omit<Product, 'id'>): Promise<Product> => apiRequest<Product>('/inventory/products', { method: 'POST', body: JSON.stringify(productData) }),
    updateProduct: (productData: Product): Promise<Product> => apiRequest<Product>(`/inventory/products/${productData.id}`, { method: 'PATCH', body: JSON.stringify(productData) }),
    deleteMultipleProducts: (productIds: string[]): Promise<void> => apiRequest<void>('/inventory/products/batch/delete', { method: 'POST', body: JSON.stringify({ ids: productIds }) }),
    addMultipleProducts: (products: Omit<Product, 'id'>[]): Promise<Product[]> => apiRequest<Product[]>('/inventory/products/batch/add', { method: 'POST', body: JSON.stringify({ products }) }),
    updateMultipleProducts: (products: Product[]): Promise<Product[]> => apiRequest<Product[]>('/inventory/products/batch/update', { method: 'POST', body: JSON.stringify({ products }) }),


    // Categories
    getCategories: (): Promise<Category[]> => apiRequest<Category[]>('/inventory/categories'),
    addCategory: (categoryData: Omit<Category, 'id'>): Promise<Category> => apiRequest<Category>('/inventory/categories', { method: 'POST', body: JSON.stringify(categoryData) }),
    updateCategory: (categoryData: Category): Promise<Category> => apiRequest<Category>(`/inventory/categories/${categoryData.id}`, { method: 'PATCH', body: JSON.stringify(categoryData) }),
    deleteCategory: (categoryId: string): Promise<void> => apiRequest<void>(`/inventory/categories/${categoryId}`, { method: 'DELETE' }),

    // Suppliers
    getSuppliers: (): Promise<Supplier[]> => apiRequest<Supplier[]>('/inventory/suppliers'),

    // Stock Movements
    getStockMovements: (): Promise<StockMovement[]> => apiRequest<StockMovement[]>('/inventory/stock-movements'),
    addStockMovement: (movementData: Omit<StockMovement, 'id' | 'timestamp'>): Promise<StockMovement> => apiRequest<StockMovement>('/inventory/stock-movements', { method: 'POST', body: JSON.stringify(movementData) }),
    addMultipleStockMovements: (movements: Omit<StockMovement, 'id' | 'timestamp'>[]): Promise<StockMovement[]> => apiRequest<StockMovement[]>('/inventory/stock-movements/batch', { method: 'POST', body: JSON.stringify({ movements }) }),

    // Services
    getServices: (): Promise<Service[]> => apiRequest<Service[]>('/services-management/services'),
    addService: (serviceData: Omit<Service, 'id'>): Promise<Service> => apiRequest<Service>('/services-management/services', { method: 'POST', body: JSON.stringify(serviceData) }),
    updateService: (serviceData: Service): Promise<Service> => apiRequest<Service>(`/services-management/services/${serviceData.id}`, { method: 'PATCH', body: JSON.stringify(serviceData) }),
    deleteService: (serviceId: string): Promise<void> => apiRequest<void>(`/services-management/services/${serviceId}`, { method: 'DELETE' }),
    
    // Service Stocks
    getServiceStocks: (): Promise<ServiceStock[]> => apiRequest<ServiceStock[]>('/services-management/service-stocks'),
    assignStockToService: (assignments: { productId: string, quantity: number, reason: string }[], serviceId: string): Promise<ServiceStock[]> => {
        return apiRequest<ServiceStock[]>(`/services-management/service-stocks/assign/${serviceId}`, {
            method: 'POST',
            body: JSON.stringify({ assignments }),
        });
    },

    // Gemini AI
    generateDescriptionForProduct: async (
        name: string,
        sku: string,
        characteristics: { key: string; value: string }[]
    ): Promise<string> => {
        const charString = characteristics.map(c => `${c.key}: ${c.value}`).join(', ');
        const prompt = `Génère une description de produit courte et attrayante en français pour le produit suivant. La description ne doit pas dépasser 2 phrases.
    - Nom du produit: ${name}
    - SKU: ${sku}
    - Caractéristiques: ${charString}`;

        try {
            // FIX: Use 'gemini-2.5-flash' model as per guidelines.
            const response: GenerateContentResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            });
            // FIX: Use response.text to correctly extract the text content.
            return response.text;
        } catch (error) {
            console.error("Error generating description with Gemini:", error);
            throw new Error("Failed to generate description.");
        }
    },
};
