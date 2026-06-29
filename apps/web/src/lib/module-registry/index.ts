// ═══════════════════════════════════════════════════════════════════════════
// MODULE REGISTRY — Entry point
//
// This file imports all module definitions and registers them.
// When adding a new module, add its import + registration here.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Module registrations ─────────────────────────────────────────────────
// Import and register each module's definition.
// This is the ONLY place in the core that references modules by name.

import { annotationsModule } from '@/features/annotations/definition';
import { archiveModule } from '@/features/archive/definition';
import { bacteriologyModule } from '@/features/bacteriology/definition';
import { biblioWatchModule } from '@/features/biblio-watch/definition';
import { biotoolsModule } from '@/features/biotools/definition';
import { budgetModule } from '@/features/budget/definition';
import { bufferCalcModule } from '@/features/buffer-calc/definition';
import { calendarModule } from '@/features/calendar/definition';
import { cellCountModule } from '@/features/cell-count/definition';
import { cellCultureModule } from '@/features/cell-culture/definition';
import { chatModule } from '@/features/chat/definition';
import { contactsModule } from '@/features/contacts/definition';
import { equipmentModule } from '@/features/equipment/definition';
import { fileStorageModule } from '@/features/file-storage/definition';
import { inspectionModule } from '@/features/inspection/definition';
import { inventoryModule } from '@/features/inventory/definition';
import { mailModule } from '@/features/mail/definition';
import { meetingModule } from '@/features/meeting/definition';
import { microplateModule } from '@/features/microplate/definition';
import { mycologyModule } from '@/features/mycology/definition';
import { notebookModule } from '@/features/notebook/definition';
import { notesModule } from '@/features/notes/definition';
import { notificationsModule } from '@/features/notifications/definition';
import { oosAlertModule } from '@/features/oos-alert/definition';
import { organizationModule } from '@/features/organization/definition';
import { pdfToolkitModule } from '@/features/pdf-toolkit/definition';
import { phylogenyModule } from '@/features/phylogeny/definition';
import { projectsModule } from '@/features/projects/definition';
import { quickshareModule } from '@/features/quickshare/definition';
import { referencesModule } from '@/features/references/definition';
import { reservationModule } from '@/features/reservation/definition';
import { signetsModule } from '@/features/signets/definition';
import { sopModule } from '@/features/sop/definition';
import { storageModule } from '@/features/storage/definition';
import { suppliersModule } from '@/features/suppliers/definition';
import { supportModule } from '@/features/support/definition';
import { validationModule } from '@/features/validation/definition';
import { videoCallModule } from '@/features/video-call/definition';
import { virologyModule } from '@/features/virology/definition';

import { registry } from './registry';

export { registry } from './registry';
export type {
  ModuleAction,
  ModuleCommand,
  ModuleDefinition,
  ModuleRoute,
  ModuleSearchProvider,
  ModuleSearchResult,
  ModuleSection,
  ModuleWidget,
} from './types';

registry.register(bacteriologyModule);
registry.register(mycologyModule);
registry.register(virologyModule);

registry.register(contactsModule);
registry.register(notesModule);
registry.register(quickshareModule);
registry.register(notificationsModule);
registry.register(supportModule);
registry.register(organizationModule);
registry.register(annotationsModule);
registry.register(chatModule);
registry.register(signetsModule);
registry.register(inspectionModule);
registry.register(biotoolsModule);
registry.register(inventoryModule);
registry.register(equipmentModule);
registry.register(storageModule);
registry.register(suppliersModule);
registry.register(bufferCalcModule);
registry.register(cellCountModule);
registry.register(notebookModule);
registry.register(microplateModule);
registry.register(phylogenyModule);
registry.register(referencesModule);
registry.register(budgetModule);
registry.register(sopModule);
registry.register(validationModule);
registry.register(oosAlertModule);
registry.register(meetingModule);
registry.register(reservationModule);
registry.register(cellCultureModule);
registry.register(projectsModule);
registry.register(archiveModule);
registry.register(fileStorageModule);
registry.register(pdfToolkitModule);
registry.register(calendarModule);
registry.register(biblioWatchModule);
registry.register(videoCallModule);
registry.register(mailModule);
