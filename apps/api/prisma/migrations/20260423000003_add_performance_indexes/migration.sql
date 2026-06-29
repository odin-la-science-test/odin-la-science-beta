-- AddIndex: performance indexes for ownerId and status columns
-- Issue #85 — PERF-4: Missing DB indexes on ownerId and status

-- ArchiveEntry
CREATE INDEX "archive_entries_ownerId_idx" ON "archive_entries"("ownerId");
CREATE INDEX "archive_entries_ownerId_archivedAt_idx" ON "archive_entries"("ownerId", "archivedAt");

-- CellCount
CREATE INDEX "cell_counts_ownerId_idx" ON "cell_counts"("ownerId");
CREATE INDEX "cell_counts_ownerId_deletedAt_idx" ON "cell_counts"("ownerId", "deletedAt");

-- OutOfSpecAlert
CREATE INDEX "out_of_spec_alerts_ownerId_idx" ON "out_of_spec_alerts"("ownerId");
CREATE INDEX "out_of_spec_alerts_status_idx" ON "out_of_spec_alerts"("status");
CREATE INDEX "out_of_spec_alerts_ownerId_deletedAt_idx" ON "out_of_spec_alerts"("ownerId", "deletedAt");

-- QualityValidation
CREATE INDEX "quality_validations_ownerId_idx" ON "quality_validations"("ownerId");
CREATE INDEX "quality_validations_status_idx" ON "quality_validations"("status");
CREATE INDEX "quality_validations_ownerId_deletedAt_idx" ON "quality_validations"("ownerId", "deletedAt");

-- Annotation
CREATE INDEX "annotations_ownerId_idx" ON "annotations"("ownerId");
CREATE INDEX "annotations_ownerId_deletedAt_idx" ON "annotations"("ownerId", "deletedAt");
CREATE INDEX "annotations_entityType_entityId_idx" ON "annotations"("entityType", "entityId");

-- Signet
CREATE INDEX "signets_ownerId_idx" ON "signets"("ownerId");
CREATE INDEX "signets_ownerId_deletedAt_idx" ON "signets"("ownerId", "deletedAt");

-- StandardProcedure
CREATE INDEX "standard_procedures_ownerId_idx" ON "standard_procedures"("ownerId");
CREATE INDEX "standard_procedures_status_idx" ON "standard_procedures"("status");
CREATE INDEX "standard_procedures_ownerId_deletedAt_idx" ON "standard_procedures"("ownerId", "deletedAt");

-- Notification
CREATE INDEX "notifications_recipientId_idx" ON "notifications"("recipientId");
CREATE INDEX "notifications_recipientId_read_idx" ON "notifications"("recipientId", "read");

-- Contact (ownerId already partially covered by unique constraint on ownerId+email)
CREATE INDEX "contacts_ownerId_deletedAt_idx" ON "contacts"("ownerId", "deletedAt");

-- CalendarEvent
CREATE INDEX "calendar_events_ownerId_idx" ON "calendar_events"("ownerId");
CREATE INDEX "calendar_events_ownerId_deletedAt_idx" ON "calendar_events"("ownerId", "deletedAt");
CREATE INDEX "calendar_events_ownerId_startAt_idx" ON "calendar_events"("ownerId", "startAt");

-- Collection
CREATE INDEX "collections_ownerId_idx" ON "collections"("ownerId");
CREATE INDEX "collections_ownerId_deletedAt_idx" ON "collections"("ownerId", "deletedAt");
CREATE INDEX "collections_ownerId_moduleId_idx" ON "collections"("ownerId", "moduleId");

-- Organization
CREATE INDEX "organizations_createdById_idx" ON "organizations"("createdById");

-- OrganizationMembership
CREATE INDEX "organization_memberships_userId_idx" ON "organization_memberships"("userId");
CREATE INDEX "organization_memberships_status_idx" ON "organization_memberships"("status");

-- SupportTicket
CREATE INDEX "support_tickets_ownerId_idx" ON "support_tickets"("ownerId");
CREATE INDEX "support_tickets_status_idx" ON "support_tickets"("status");
CREATE INDEX "support_tickets_ownerId_deletedAt_idx" ON "support_tickets"("ownerId", "deletedAt");

-- Budget
CREATE INDEX "budgets_ownerId_idx" ON "budgets"("ownerId");
CREATE INDEX "budgets_ownerId_deletedAt_idx" ON "budgets"("ownerId", "deletedAt");

-- MicroPlate
CREATE INDEX "micro_plates_ownerId_idx" ON "micro_plates"("ownerId");
CREATE INDEX "micro_plates_ownerId_deletedAt_idx" ON "micro_plates"("ownerId", "deletedAt");

-- Notebook
CREATE INDEX "notebooks_ownerId_idx" ON "notebooks"("ownerId");
CREATE INDEX "notebooks_ownerId_deletedAt_idx" ON "notebooks"("ownerId", "deletedAt");

-- NotebookEntry
CREATE INDEX "notebook_entries_ownerId_idx" ON "notebook_entries"("ownerId");
CREATE INDEX "notebook_entries_status_idx" ON "notebook_entries"("status");
CREATE INDEX "notebook_entries_ownerId_deletedAt_idx" ON "notebook_entries"("ownerId", "deletedAt");

-- Supplier
CREATE INDEX "suppliers_ownerId_idx" ON "suppliers"("ownerId");
CREATE INDEX "suppliers_ownerId_deletedAt_idx" ON "suppliers"("ownerId", "deletedAt");

-- BiblioReference
CREATE INDEX "biblio_references_ownerId_idx" ON "biblio_references"("ownerId");
CREATE INDEX "biblio_references_ownerId_deletedAt_idx" ON "biblio_references"("ownerId", "deletedAt");

-- Meeting
CREATE INDEX "meetings_ownerId_idx" ON "meetings"("ownerId");
CREATE INDEX "meetings_status_idx" ON "meetings"("status");
CREATE INDEX "meetings_ownerId_deletedAt_idx" ON "meetings"("ownerId", "deletedAt");

-- Reservation
CREATE INDEX "reservations_ownerId_idx" ON "reservations"("ownerId");
CREATE INDEX "reservations_status_idx" ON "reservations"("status");
CREATE INDEX "reservations_ownerId_deletedAt_idx" ON "reservations"("ownerId", "deletedAt");
CREATE INDEX "reservations_equipmentId_startDate_endDate_idx" ON "reservations"("equipmentId", "startDate", "endDate");

-- Note
CREATE INDEX "notes_ownerId_idx" ON "notes"("ownerId");
CREATE INDEX "notes_ownerId_deletedAt_idx" ON "notes"("ownerId", "deletedAt");

-- SharedItem
CREATE INDEX "shared_items_ownerId_idx" ON "shared_items"("ownerId");
CREATE INDEX "shared_items_ownerId_deletedAt_idx" ON "shared_items"("ownerId", "deletedAt");

-- Project
CREATE INDEX "projects_ownerId_idx" ON "projects"("ownerId");
CREATE INDEX "projects_status_idx" ON "projects"("status");
CREATE INDEX "projects_ownerId_deletedAt_idx" ON "projects"("ownerId", "deletedAt");

-- CellCulture
CREATE INDEX "cell_cultures_ownerId_idx" ON "cell_cultures"("ownerId");
CREATE INDEX "cell_cultures_status_idx" ON "cell_cultures"("status");
CREATE INDEX "cell_cultures_ownerId_deletedAt_idx" ON "cell_cultures"("ownerId", "deletedAt");

-- StoredFile
CREATE INDEX "stored_files_ownerId_idx" ON "stored_files"("ownerId");
CREATE INDEX "stored_files_ownerId_deletedAt_idx" ON "stored_files"("ownerId", "deletedAt");

-- Equipment
CREATE INDEX "equipment_ownerId_idx" ON "equipment"("ownerId");
CREATE INDEX "equipment_status_idx" ON "equipment"("status");
CREATE INDEX "equipment_ownerId_deletedAt_idx" ON "equipment"("ownerId", "deletedAt");

-- InventoryItem
CREATE INDEX "inventory_items_ownerId_idx" ON "inventory_items"("ownerId");
CREATE INDEX "inventory_items_ownerId_deletedAt_idx" ON "inventory_items"("ownerId", "deletedAt");

-- WatchAlert
CREATE INDEX "watch_alerts_ownerId_idx" ON "watch_alerts"("ownerId");
CREATE INDEX "watch_alerts_ownerId_deletedAt_idx" ON "watch_alerts"("ownerId", "deletedAt");
