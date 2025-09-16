/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

export type Permission = 
  | 'MANAGE_USERS_AND_ROLES'
  | 'VIEW_AUDIT_LOG'
  | 'MANAGE_INVENTORY'
  | 'VIEW_INVENTORY';

export interface Role {
  id: string;
  name: string;
  permissions: Permission[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  roleId: string;
  status: 'active' | 'disabled';
  // Optional fields for joined data
  role?: Role;
  permissions?: Permission[];
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  quantity: number; // This is now TOTAL quantity
  lowStockThreshold: number;
  purchasePrice: number;
  categoryId: string;
  supplierId: string;
  description?: string;
  characteristics: { key: string; value: string }[];
}

export interface Category {
  id: string;
  name: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  serviceId?: string;
  type: 'in' | 'out';
  quantity: number;
  timestamp: string; // ISO 8601 date string
  reason: string;
  userId?: string;
  userName?: string;
}

export interface Service {
    id: string;
    name: string;
}

export interface ServiceStock {
  id: string;
  productId: string;
  serviceId: string;
  quantity: number;
}

export interface ProductFilter {
    // FIX: Add index signature to allow for dynamic filter keys and resolve assignment error.
    [key:string]: string | undefined;
    categoryId?: string;
    categoryName?: string;
    supplierId?: string;
    serviceId?: string;
    serviceName?: string;
    status?: 'in_stock' | 'low_stock' | 'out_of_stock' | 'low_unassigned_stock';
    searchTerm?: string;
    movementAction?: 'in' | 'out';
}