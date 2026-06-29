import {
  supplierControllerBatchDelete,
  supplierControllerCreate,
  supplierControllerCreateContact,
  supplierControllerDelete,
  supplierControllerDeleteContact,
  supplierControllerFindAll,
  supplierControllerFindAllContacts,
  supplierControllerFindById,
  supplierControllerRestore,
  supplierControllerSearch,
  supplierControllerUpdate,
} from '@/api/generated/suppliers/suppliers';
import { type ApiResult, orvalCrudApi } from '@/api/module-api-factory';

import type {
  CreateSupplierContactRequest,
  CreateSupplierRequest,
  Supplier,
  SupplierContact,
  UpdateSupplierRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIERS API — backed by the orval-generated client (AgDR-0080)
//
// Contacts are a sub-resource; only list/create/delete have routes (no single
// get / update / search-contacts — those FE methods were phantoms).
// ═══════════════════════════════════════════════════════════════════════════

export const suppliersApi = orvalCrudApi<Supplier, CreateSupplierRequest, UpdateSupplierRequest>({
  getAll: () => supplierControllerFindAll().then((r) => r.data),
  getById: (id) => supplierControllerFindById(id),
  search: (query) => supplierControllerSearch({ query }).then((r) => r.data),
  create: (data) => supplierControllerCreate(data),
  update: (id, data) => supplierControllerUpdate(id, data),
  delete: (id) => supplierControllerDelete(id),
  restore: (id) => supplierControllerRestore(id),
  batchDelete: (ids) => supplierControllerBatchDelete({ ids }),
});

export const supplierContactsApi = {
  getContacts: (supplierId: number): Promise<ApiResult<SupplierContact[]>> =>
    supplierControllerFindAllContacts(supplierId).then((r) => ({ data: r.data })),

  createContact: (
    supplierId: number,
    data: CreateSupplierContactRequest,
  ): Promise<ApiResult<SupplierContact>> =>
    supplierControllerCreateContact(supplierId, data).then((contact) => ({ data: contact })),

  deleteContact: (supplierId: number, contactId: number) =>
    supplierControllerDeleteContact(supplierId, contactId),
};
