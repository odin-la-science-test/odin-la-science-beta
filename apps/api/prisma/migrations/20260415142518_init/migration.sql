-- CreateEnum
CREATE TYPE "OosStatus" AS ENUM ('OPEN', 'INVESTIGATED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "ValidationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PhyloMethod" AS ENUM ('NJ', 'UPGMA', 'ML');

-- CreateEnum
CREATE TYPE "GramStatus" AS ENUM ('POSITIVE', 'NEGATIVE', 'VARIABLE');

-- CreateEnum
CREATE TYPE "BacterialMorphology" AS ENUM ('COCCI', 'BACILLI', 'SPIRAL', 'COCCOBACILLI');

-- CreateEnum
CREATE TYPE "HemolysisType" AS ENUM ('ALPHA', 'BETA', 'GAMMA');

-- CreateEnum
CREATE TYPE "FungusType" AS ENUM ('LEVURES', 'MOISISSURES', 'CHAMPIGNONS_FILAMENTEUX');

-- CreateEnum
CREATE TYPE "FungusCategory" AS ENUM ('PATHOGENES', 'COMESTIBLES', 'TOXIQUES', 'MEDICINAUX', 'FERMENTATION', 'CULTURE', 'DIAGNOSTIC');

-- CreateEnum
CREATE TYPE "AnnotationColor" AS ENUM ('YELLOW', 'GREEN', 'BLUE', 'PINK');

-- CreateEnum
CREATE TYPE "SopStatus" AS ENUM ('DRAFT', 'ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "EventColor" AS ENUM ('BLUE', 'RED', 'GREEN', 'YELLOW', 'ORANGE', 'PURPLE', 'PINK', 'GRAY');

-- CreateEnum
CREATE TYPE "RecurrenceType" AS ENUM ('NONE', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "CollectionVisibility" AS ENUM ('PRIVATE', 'ORGANIZATION', 'PUBLIC');

-- CreateEnum
CREATE TYPE "CollectionEditPolicy" AS ENUM ('OWNER_ONLY', 'COLLABORATORS', 'ORGANIZATION');

-- CreateEnum
CREATE TYPE "CollectionRole" AS ENUM ('VIEWER', 'EDITOR');

-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('UNIVERSITE', 'ENTREPRISE', 'HOPITAL', 'INSTITUT', 'ASSOCIATION', 'AUTRE');

-- CreateEnum
CREATE TYPE "OrganizationRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('INVITED', 'ACTIVE', 'REMOVED');

-- CreateEnum
CREATE TYPE "TicketCategory" AS ENUM ('BUG', 'FEATURE_REQUEST', 'QUESTION', 'BILLING', 'OTHER');

-- CreateEnum
CREATE TYPE "TicketPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED');

-- CreateEnum
CREATE TYPE "MeetingStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "NoteColor" AS ENUM ('BLUE', 'RED', 'GREEN', 'YELLOW', 'PURPLE', 'ORANGE');

-- CreateEnum
CREATE TYPE "ShareType" AS ENUM ('TEXT', 'FILE');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MemberRole" AS ENUM ('LEAD', 'CONTRIBUTOR', 'OBSERVER');

-- CreateEnum
CREATE TYPE "CultureStatus" AS ENUM ('ACTIVE', 'ARCHIVED', 'CONTAMINATED');

-- CreateEnum
CREATE TYPE "EquipmentStatus" AS ENUM ('OPERATIONAL', 'MAINTENANCE', 'OUT_OF_SERVICE');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('GUEST', 'STUDENT', 'PROFESSIONAL', 'ADMIN');

-- CreateEnum
CREATE TYPE "AuthProvider" AS ENUM ('LOCAL', 'GOOGLE', 'CAS_UNIV_LILLE');

-- CreateTable
CREATE TABLE "archive_entries" (
    "id" BIGSERIAL NOT NULL,
    "sourceModule" VARCHAR(50) NOT NULL,
    "entityId" BIGINT NOT NULL,
    "entityType" VARCHAR(100) NOT NULL,
    "entitySnapshot" TEXT NOT NULL,
    "tags" VARCHAR(500),
    "notes" TEXT,
    "archivedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "archive_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cell_counts" (
    "id" BIGSERIAL NOT NULL,
    "date" TIMESTAMPTZ NOT NULL,
    "sampleId" VARCHAR(100),
    "totalWbc" INTEGER,
    "neutrophils" INTEGER,
    "eosinophils" INTEGER,
    "basophils" INTEGER,
    "monocytes" INTEGER,
    "lymphocytes" INTEGER,
    "erythrocytes" BIGINT,
    "platelets" BIGINT,
    "concentration" DOUBLE PRECISION,
    "volume" DOUBLE PRECISION,
    "dilutionFactor" DOUBLE PRECISION,
    "erythrocyteAnomalies" TEXT,
    "leukocyteAnomalies" TEXT,
    "notes" TEXT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "cell_counts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "out_of_spec_alerts" (
    "id" BIGSERIAL NOT NULL,
    "sourceModule" VARCHAR(50) NOT NULL,
    "entityId" BIGINT NOT NULL,
    "parameter" VARCHAR(255) NOT NULL,
    "expectedMin" DOUBLE PRECISION,
    "expectedMax" DOUBLE PRECISION,
    "actualValue" DOUBLE PRECISION NOT NULL,
    "status" "OosStatus" NOT NULL DEFAULT 'OPEN',
    "investigationNotes" TEXT,
    "resolvedBy" VARCHAR(255),
    "resolvedAt" TIMESTAMPTZ,
    "detectedAt" TIMESTAMPTZ NOT NULL,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "out_of_spec_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quality_validations" (
    "id" BIGSERIAL NOT NULL,
    "sourceModule" VARCHAR(50) NOT NULL,
    "entityId" BIGINT NOT NULL,
    "status" "ValidationStatus" NOT NULL DEFAULT 'PENDING',
    "submittedBy" VARCHAR(255) NOT NULL,
    "validatedBy" VARCHAR(255),
    "validatedAt" TIMESTAMPTZ,
    "comments" TEXT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "quality_validations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phylo_trees" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "method" "PhyloMethod" NOT NULL,
    "description" TEXT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "phylo_trees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phylo_nodes" (
    "id" BIGSERIAL NOT NULL,
    "treeId" BIGINT NOT NULL,
    "label" VARCHAR(255),
    "parentNodeId" BIGINT,
    "branchLength" DOUBLE PRECISION,
    "linkedSpeciesModule" VARCHAR(50),
    "linkedSpeciesId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "phylo_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bacteria" (
    "id" BIGSERIAL NOT NULL,
    "species" VARCHAR(255) NOT NULL,
    "strain" VARCHAR(255),
    "gram" "GramStatus",
    "morpho" "BacterialMorphology",
    "genomeSize" DOUBLE PRECISION,
    "mlst" VARCHAR(255),
    "pathogenicity" TEXT,
    "habitat" TEXT,
    "maldiProfile" TEXT,
    "catalase" BOOLEAN,
    "oxydase" BOOLEAN,
    "coagulase" BOOLEAN,
    "lactose" BOOLEAN,
    "indole" BOOLEAN,
    "mannitol" BOOLEAN,
    "mobilite" BOOLEAN,
    "hemolyse" "HemolysisType",
    "plasmids" TEXT[],
    "snpSignature" INTEGER[],
    "resistanceGenes" TEXT[],
    "virulenceFactors" TEXT[],
    "apiCodes" JSONB[],

    CONSTRAINT "bacteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fungi" (
    "id" BIGSERIAL NOT NULL,
    "species" VARCHAR(255) NOT NULL,
    "type" "FungusType",
    "category" "FungusCategory",
    "description" TEXT,
    "habitat" TEXT,
    "morphology" TEXT,
    "optimalTemperature" DOUBLE PRECISION,
    "maximalTemperature" DOUBLE PRECISION,
    "applications" TEXT,
    "metabolism" TEXT,
    "pathogenicity" TEXT,
    "cultureMedium" TEXT,
    "aerobic" BOOLEAN,
    "dimorphic" BOOLEAN,
    "encapsulated" BOOLEAN,
    "melaninProducer" BOOLEAN,
    "reproduction" TEXT,
    "toxins" TEXT,
    "allergens" TEXT,
    "secondaryMetabolites" TEXT[],
    "enzymes" TEXT[],
    "degradableSubstrates" TEXT[],
    "hosts" TEXT[],
    "apiCodes" JSONB[],

    CONSTRAINT "fungi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "annotations" (
    "id" BIGSERIAL NOT NULL,
    "entityType" VARCHAR(255) NOT NULL,
    "entityId" BIGINT NOT NULL,
    "content" VARCHAR(2000) NOT NULL,
    "color" "AnnotationColor" NOT NULL DEFAULT 'YELLOW',
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "annotations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "signets" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "signets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "signet_items" (
    "id" BIGSERIAL NOT NULL,
    "signetId" BIGINT NOT NULL,
    "entityType" VARCHAR(255) NOT NULL,
    "entityId" BIGINT NOT NULL,
    "addedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "signet_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "standard_procedures" (
    "id" BIGSERIAL NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "version" VARCHAR(20) NOT NULL,
    "content" TEXT,
    "category" VARCHAR(100),
    "status" "SopStatus" NOT NULL DEFAULT 'DRAFT',
    "approvedBy" VARCHAR(255),
    "approvedAt" TIMESTAMPTZ,
    "effectiveDate" TIMESTAMPTZ,
    "reviewDate" TIMESTAMPTZ,
    "tags" VARCHAR(500),
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "standard_procedures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" BIGSERIAL NOT NULL,
    "type" VARCHAR(255) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "message" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "actionUrl" VARCHAR(500),
    "metadata" TEXT,
    "recipientId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "id" BIGSERIAL NOT NULL,
    "firstName" VARCHAR(255),
    "lastName" VARCHAR(255),
    "email" VARCHAR(255),
    "phone" VARCHAR(30),
    "organization" VARCHAR(255),
    "jobTitle" VARCHAR(255),
    "notes" TEXT,
    "favorite" BOOLEAN NOT NULL DEFAULT false,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "calendar_events" (
    "id" BIGSERIAL NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "description" TEXT,
    "startAt" TIMESTAMPTZ NOT NULL,
    "endAt" TIMESTAMPTZ,
    "allDay" BOOLEAN NOT NULL DEFAULT false,
    "location" VARCHAR(500),
    "color" "EventColor" NOT NULL DEFAULT 'BLUE',
    "recurrence" "RecurrenceType" NOT NULL DEFAULT 'NONE',
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "calendar_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collections" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "moduleId" VARCHAR(100) NOT NULL,
    "visibility" "CollectionVisibility" NOT NULL DEFAULT 'PRIVATE',
    "editPolicy" "CollectionEditPolicy" NOT NULL DEFAULT 'OWNER_ONLY',
    "forkable" BOOLEAN NOT NULL DEFAULT false,
    "system" BOOLEAN NOT NULL DEFAULT false,
    "defaultCollection" BOOLEAN NOT NULL DEFAULT false,
    "forkedFromId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_memberships" (
    "id" BIGSERIAL NOT NULL,
    "collectionId" BIGINT NOT NULL,
    "userId" BIGINT NOT NULL,
    "role" "CollectionRole" NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "type" "OrganizationType",
    "website" VARCHAR(500),
    "createdById" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_memberships" (
    "id" BIGSERIAL NOT NULL,
    "organizationId" BIGINT NOT NULL,
    "userId" BIGINT NOT NULL,
    "role" "OrganizationRole" NOT NULL DEFAULT 'MEMBER',
    "status" "MembershipStatus" NOT NULL DEFAULT 'INVITED',
    "joinedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organization_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supervision_relationships" (
    "id" BIGSERIAL NOT NULL,
    "supervisorId" BIGINT NOT NULL,
    "superviseeId" BIGINT NOT NULL,
    "organizationId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "supervision_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_tickets" (
    "id" BIGSERIAL NOT NULL,
    "subject" VARCHAR(500) NOT NULL,
    "description" TEXT,
    "category" "TicketCategory",
    "priority" "TicketPriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "TicketStatus" NOT NULL DEFAULT 'OPEN',
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_messages" (
    "id" BIGSERIAL NOT NULL,
    "ticketId" BIGINT NOT NULL,
    "authorId" BIGINT NOT NULL,
    "content" TEXT NOT NULL,
    "isFromSupport" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ticket_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budgets" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'EUR',
    "period" VARCHAR(50),
    "description" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "budgets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_expenses" (
    "id" BIGSERIAL NOT NULL,
    "budgetId" BIGINT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "date" TIMESTAMPTZ NOT NULL,
    "linkedItemId" BIGINT,
    "notes" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "budget_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "micro_plates" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "format" VARCHAR(20) NOT NULL,
    "description" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "micro_plates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wells" (
    "id" BIGSERIAL NOT NULL,
    "plateId" BIGINT NOT NULL,
    "row" VARCHAR(5) NOT NULL,
    "column" INTEGER NOT NULL,
    "sampleType" VARCHAR(100),
    "sampleId" VARCHAR(100),
    "content" VARCHAR(255),
    "concentration" DOUBLE PRECISION,
    "volume" DOUBLE PRECISION,
    "notes" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "wells_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notebooks" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "notebooks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notebook_entries" (
    "id" BIGSERIAL NOT NULL,
    "notebookId" BIGINT NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "content" TEXT,
    "entryDate" TIMESTAMPTZ NOT NULL,
    "tags" VARCHAR(500),
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "notebook_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "siret" VARCHAR(50),
    "website" VARCHAR(500),
    "address" TEXT,
    "phone" VARCHAR(30),
    "email" VARCHAR(255),
    "paymentTerms" VARCHAR(255),
    "deliveryDelay" VARCHAR(100),
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "supplier_contacts" (
    "id" BIGSERIAL NOT NULL,
    "supplierId" BIGINT NOT NULL,
    "name" VARCHAR(255),
    "email" VARCHAR(255),
    "phone" VARCHAR(30),
    "role" VARCHAR(100),
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "supplier_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "biblio_references" (
    "id" BIGSERIAL NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "authors" TEXT,
    "journal" VARCHAR(255),
    "year" INTEGER,
    "doi" VARCHAR(100),
    "abstract_text" TEXT,
    "type" VARCHAR(50),
    "tags" VARCHAR(500),
    "pdfUrl" VARCHAR(500),
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "biblio_references_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reference_collections" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "ownerId" BIGINT NOT NULL,

    CONSTRAINT "reference_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reference_collection_items" (
    "id" BIGSERIAL NOT NULL,
    "collectionId" BIGINT NOT NULL,
    "referenceId" BIGINT NOT NULL,
    "addedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reference_collection_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetings" (
    "id" BIGSERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "date" TIMESTAMPTZ NOT NULL,
    "startTime" TIMESTAMPTZ NOT NULL,
    "endTime" TIMESTAMPTZ,
    "duration" INTEGER,
    "location" VARCHAR(255),
    "organizerId" BIGINT NOT NULL,
    "participantIds" TEXT,
    "status" "MeetingStatus" NOT NULL DEFAULT 'SCHEDULED',
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "meetings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservations" (
    "id" BIGSERIAL NOT NULL,
    "equipmentId" BIGINT NOT NULL,
    "startDate" TIMESTAMPTZ NOT NULL,
    "endDate" TIMESTAMPTZ NOT NULL,
    "status" "ReservationStatus" NOT NULL DEFAULT 'PENDING',
    "purpose" VARCHAR(500),
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "reservations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notes" (
    "id" BIGSERIAL NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "content" TEXT,
    "color" "NoteColor",
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "tags" VARCHAR(500),
    "imageFilename" VARCHAR(255),
    "imageOriginalName" VARCHAR(255),
    "imageContentType" VARCHAR(100),
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shared_items" (
    "id" BIGSERIAL NOT NULL,
    "shareCode" VARCHAR(12) NOT NULL,
    "title" VARCHAR(255),
    "type" "ShareType" NOT NULL,
    "textContent" TEXT,
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "maxDownloads" INTEGER,
    "expiresAt" TIMESTAMPTZ,
    "recipientEmail" VARCHAR(255),
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "shared_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shared_files" (
    "id" BIGSERIAL NOT NULL,
    "sharedItemId" BIGINT NOT NULL,
    "originalFilename" VARCHAR(500) NOT NULL,
    "storedFilename" VARCHAR(500) NOT NULL,
    "contentType" VARCHAR(255),
    "fileSize" BIGINT,

    CONSTRAINT "shared_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "startDate" TIMESTAMPTZ,
    "endDate" TIMESTAMPTZ,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_milestones" (
    "id" BIGSERIAL NOT NULL,
    "projectId" BIGINT NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "dueDate" TIMESTAMPTZ,
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "description" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "project_milestones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_experiments" (
    "id" BIGSERIAL NOT NULL,
    "projectId" BIGINT NOT NULL,
    "milestoneId" BIGINT,
    "name" VARCHAR(255) NOT NULL,
    "protocol" TEXT,
    "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
    "assigneeId" BIGINT,
    "startDate" TIMESTAMPTZ,
    "endDate" TIMESTAMPTZ,
    "notes" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "project_experiments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_members" (
    "id" BIGSERIAL NOT NULL,
    "projectId" BIGINT NOT NULL,
    "userId" BIGINT NOT NULL,
    "role" "MemberRole" NOT NULL DEFAULT 'CONTRIBUTOR',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "project_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cell_cultures" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "species" VARCHAR(255),
    "strain" VARCHAR(255),
    "status" "CultureStatus" NOT NULL DEFAULT 'ACTIVE',
    "passageNumber" INTEGER NOT NULL DEFAULT 0,
    "origin" VARCHAR(255),
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "cell_cultures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cell_culture_cryo_samples" (
    "id" BIGSERIAL NOT NULL,
    "cultureId" BIGINT NOT NULL,
    "storageLocationId" BIGINT,
    "frozenAt" TIMESTAMPTZ NOT NULL,
    "frozenBy" VARCHAR(255),
    "cellCount" BIGINT,
    "viability" DOUBLE PRECISION,
    "notes" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "cell_culture_cryo_samples_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cell_culture_passages" (
    "id" BIGSERIAL NOT NULL,
    "cultureId" BIGINT NOT NULL,
    "passageNumber" INTEGER NOT NULL,
    "date" TIMESTAMPTZ NOT NULL,
    "mediumItemId" BIGINT,
    "splitRatio" VARCHAR(50),
    "notes" TEXT,
    "performedBy" VARCHAR(255),
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "cell_culture_passages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_locations" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "parentLocationId" BIGINT,
    "temperature" DOUBLE PRECISION,
    "description" TEXT,
    "ownerId" BIGINT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "storage_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stored_files" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "originalFilename" VARCHAR(255) NOT NULL,
    "storedFilename" VARCHAR(255) NOT NULL,
    "path" VARCHAR(500),
    "size" BIGINT NOT NULL,
    "mimeType" VARCHAR(100),
    "description" TEXT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "stored_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "type" VARCHAR(255),
    "brand" VARCHAR(255),
    "equipment_model" VARCHAR(255),
    "serialNumber" VARCHAR(100),
    "status" "EquipmentStatus" NOT NULL DEFAULT 'OPERATIONAL',
    "nextMaintenanceDate" TIMESTAMPTZ,
    "locationId" BIGINT,
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "equipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventory_items" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "type" VARCHAR(100) NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "unit" VARCHAR(50),
    "minQuantity" DOUBLE PRECISION,
    "lotNumber" VARCHAR(100),
    "supplier" VARCHAR(255),
    "expirationDate" TIMESTAMPTZ,
    "storageLocationId" BIGINT,
    "notes" TEXT,
    "collectionId" BIGINT,
    "ownerId" BIGINT NOT NULL,
    "deletedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "password" VARCHAR(255),
    "firstName" VARCHAR(255) NOT NULL,
    "lastName" VARCHAR(255) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'STUDENT',
    "avatarId" VARCHAR(100),
    "authProvider" "AuthProvider" NOT NULL DEFAULT 'LOCAL',
    "externalId" VARCHAR(255),
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_verification_tokens" (
    "id" BIGSERIAL NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "userId" BIGINT NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" BIGSERIAL NOT NULL,
    "tokenHash" VARCHAR(64) NOT NULL,
    "userId" BIGINT NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "requestedFromIp" VARCHAR(50),
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" TEXT NOT NULL,
    "userId" BIGINT NOT NULL,
    "refreshTokenHash" VARCHAR(255) NOT NULL,
    "deviceInfo" VARCHAR(255) NOT NULL,
    "ipAddress" VARCHAR(50) NOT NULL,
    "deviceFingerprint" VARCHAR(64),
    "lastActiveAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_preferences" (
    "id" BIGSERIAL NOT NULL,
    "userId" BIGINT NOT NULL,
    "preferencesJson" TEXT NOT NULL,
    "lastModified" TIMESTAMPTZ NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contacts_ownerId_email_key" ON "contacts"("ownerId", "email");

-- CreateIndex
CREATE UNIQUE INDEX "collection_memberships_collectionId_userId_key" ON "collection_memberships"("collectionId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "organization_memberships_organizationId_userId_key" ON "organization_memberships"("organizationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "supervision_relationships_supervisorId_superviseeId_key" ON "supervision_relationships"("supervisorId", "superviseeId");

-- CreateIndex
CREATE UNIQUE INDEX "shared_items_shareCode_key" ON "shared_items"("shareCode");

-- CreateIndex
CREATE UNIQUE INDEX "project_members_projectId_userId_key" ON "project_members"("projectId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "storage_locations_code_key" ON "storage_locations"("code");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "email_verification_tokens_tokenHash_idx" ON "email_verification_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "email_verification_tokens_userId_idx" ON "email_verification_tokens"("userId");

-- CreateIndex
CREATE INDEX "password_reset_tokens_tokenHash_idx" ON "password_reset_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "password_reset_tokens_userId_idx" ON "password_reset_tokens"("userId");

-- CreateIndex
CREATE INDEX "user_sessions_userId_idx" ON "user_sessions"("userId");

-- CreateIndex
CREATE INDEX "user_sessions_refreshTokenHash_idx" ON "user_sessions"("refreshTokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_userId_key" ON "user_preferences"("userId");

-- AddForeignKey
ALTER TABLE "phylo_nodes" ADD CONSTRAINT "phylo_nodes_treeId_fkey" FOREIGN KEY ("treeId") REFERENCES "phylo_trees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "phylo_nodes" ADD CONSTRAINT "phylo_nodes_parentNodeId_fkey" FOREIGN KEY ("parentNodeId") REFERENCES "phylo_nodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signet_items" ADD CONSTRAINT "signet_items_signetId_fkey" FOREIGN KEY ("signetId") REFERENCES "signets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collections" ADD CONSTRAINT "collections_forkedFromId_fkey" FOREIGN KEY ("forkedFromId") REFERENCES "collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_memberships" ADD CONSTRAINT "collection_memberships_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_memberships" ADD CONSTRAINT "organization_memberships_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supervision_relationships" ADD CONSTRAINT "supervision_relationships_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_messages" ADD CONSTRAINT "ticket_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "support_tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "budget_expenses" ADD CONSTRAINT "budget_expenses_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "budgets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wells" ADD CONSTRAINT "wells_plateId_fkey" FOREIGN KEY ("plateId") REFERENCES "micro_plates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notebook_entries" ADD CONSTRAINT "notebook_entries_notebookId_fkey" FOREIGN KEY ("notebookId") REFERENCES "notebooks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "supplier_contacts" ADD CONSTRAINT "supplier_contacts_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "suppliers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reference_collection_items" ADD CONSTRAINT "reference_collection_items_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "reference_collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reference_collection_items" ADD CONSTRAINT "reference_collection_items_referenceId_fkey" FOREIGN KEY ("referenceId") REFERENCES "biblio_references"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shared_files" ADD CONSTRAINT "shared_files_sharedItemId_fkey" FOREIGN KEY ("sharedItemId") REFERENCES "shared_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_milestones" ADD CONSTRAINT "project_milestones_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_experiments" ADD CONSTRAINT "project_experiments_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_experiments" ADD CONSTRAINT "project_experiments_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "project_milestones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cell_culture_cryo_samples" ADD CONSTRAINT "cell_culture_cryo_samples_cultureId_fkey" FOREIGN KEY ("cultureId") REFERENCES "cell_cultures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cell_culture_passages" ADD CONSTRAINT "cell_culture_passages_cultureId_fkey" FOREIGN KEY ("cultureId") REFERENCES "cell_cultures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_locations" ADD CONSTRAINT "storage_locations_parentLocationId_fkey" FOREIGN KEY ("parentLocationId") REFERENCES "storage_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
