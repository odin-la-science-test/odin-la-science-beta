import { z } from 'zod';

// ═══════════════════════════════════════════════════════════════════════════
// SUPPLIER FORM SCHEMA - Zod validation for the supplier form
// ═══════════════════════════════════════════════════════════════════════════

export const supplierFormSchema = z.object({
  name: z
    .string()
    .min(1, 'suppliers.validation.nameRequired')
    .max(200, 'suppliers.validation.nameTooLong'),
  siret: z.string().max(50, 'suppliers.validation.siretTooLong').default(''),
  website: z
    .string()
    .max(500, 'suppliers.validation.websiteTooLong')
    .refine((v) => !v || /^https?:\/\/.+/.test(v), 'suppliers.validation.websiteInvalid')
    .default(''),
  address: z.string().max(500, 'suppliers.validation.addressTooLong').default(''),
  phone: z.string().max(50, 'suppliers.validation.phoneTooLong').default(''),
  email: z.union([z.email('suppliers.validation.emailInvalid'), z.literal('')]).default(''),
  paymentTerms: z.string().max(200, 'suppliers.validation.paymentTermsTooLong').default(''),
  deliveryDelay: z.string().max(100, 'suppliers.validation.deliveryDelayTooLong').default(''),
  notes: z.string().max(2000, 'suppliers.validation.notesTooLong').default(''),
});

export type SupplierFormData = z.infer<typeof supplierFormSchema>;
