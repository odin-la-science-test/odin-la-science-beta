// CASL subjects — map to the OLS resources protected by access rules
// 'all' is the CASL wildcard (Manage + all = full access)
export type AppSubjects =
  | 'User'
  | 'Organization'
  | 'Budget'
  | 'BudgetItem'
  | 'InventoryItem'
  | 'StorageLocation'
  | 'Supplier'
  | 'SupportTicket'
  | 'all';
