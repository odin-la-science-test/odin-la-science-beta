import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { supplierContactsApi, suppliersApi } from './api';
import type {
  CreateSupplierContactRequest,
  CreateSupplierRequest,
  Supplier,
  UpdateSupplierRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIERS HOOKS - CRUD factory + manual contact hooks
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Supplier, CreateSupplierRequest, UpdateSupplierRequest>(
  suppliersApi,
  'suppliers',
  {
    optimistic: true,
    events: {
      created: 'suppliers:created',
      updated: 'suppliers:updated',
      deleted: 'suppliers:deleted',
    },
    deleteErrorKey: 'suppliers.deleteError',
    moduleId: 'suppliers',
  },
);

export const supplierKeys = crud.keys;
export const useMySuppliers = crud.useList;
export const useSupplierDetail = crud.useDetail;
export const useSearchSuppliers = crud.useSearch;
export const useCreateSupplier = crud.useCreate;
export const useUpdateSupplier = crud.useUpdate;
export const useDeleteSupplier = crud.useDelete;
export const useRestoreSupplier = crud.useRestore;
export const useBatchDeleteSuppliers = crud.useBatchDelete;

// --- Supplier Contacts ---

const contactKeys = {
  all: (supplierId: number) => ['supplier-contacts', supplierId] as const,
};

export function useSupplierContacts(supplierId: number | null) {
  return useQuery({
    queryKey: contactKeys.all(supplierId!),
    queryFn: () => supplierContactsApi.getContacts(supplierId!).then((r) => r.data),
    enabled: supplierId != null,
  });
}

export function useCreateSupplierContact(supplierId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSupplierContactRequest) =>
      supplierContactsApi.createContact(supplierId, data).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: contactKeys.all(supplierId) }),
  });
}

// No update-contact hook: the backend exposes no
// `PUT /suppliers/{id}/contacts/{contactId}` route.

export function useDeleteSupplierContact(supplierId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contactId: number) => supplierContactsApi.deleteContact(supplierId, contactId),
    onSuccess: () => qc.invalidateQueries({ queryKey: contactKeys.all(supplierId) }),
  });
}
