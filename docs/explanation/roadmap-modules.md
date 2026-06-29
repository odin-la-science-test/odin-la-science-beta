# Module roadmap — Partner-requested enrichments

> Original requests translated into OLS technical specs (platform patterns: `ResizablePanelGroup`, `ToggleGroup`, `ModuleLayout`, `createCollectionPage`, etc.).
>
> This document is the priority enrichment backlog for existing modules.
> Reference entity and SPI specs remain in `reference/modules.md`.

---

## cahier-de-labo — enrichments

```
NotebookEntry (update):
  + template            : enum PROTOCOL/OBSERVATION/RESULT/BLANK (default BLANK)
  + status              : enum DRAFT/IN_REVIEW/SIGNED (default DRAFT)
  + signedBy            : User?       (null until author signature)
  + signedAt            : DateTime?
  + counterSignedBy     : User?       (reviewer)
  + counterSignedAt     : DateTime?
  + projectId           : number?     (soft link → ProjectQuerySPI)
  + assigneeId          : number?     (→ UserQuerySPI)
  + alertPriority       : enum LOW/MEDIUM/HIGH/CRITICAL (default MEDIUM)
  + dueDate             : Date?
  + linkedEquipmentIds  : number[]    (→ EquipmentQuerySPI, stored as JSON, read-only)

Consumes (addition):
  ProjectQuerySPI      — to link an entry to a project
  EquipmentQuerySPI    — to link an entry to equipment

Emitted events (addition):
  EntrySubmittedForReviewEvent(entryId, entryTitle, reviewerEmail)    → notifications
  EntrySignedEvent(entryId, entryTitle, authorEmail)                  → notifications
  EntryCounterSignedEvent(entryId, entryTitle, reviewerEmail)         → notifications

NotebookQuerySPI (update):
  + getEntriesByStatus(status: string, email: string): Promise<NotebookEntry[]>
  + getPendingReviews(reviewerEmail: string): Promise<NotebookEntry[]>

UI pattern:
  ResizablePanelGroup (horizontal):
    - Left panel: DataTable/entry stream — status + template + alertPriority badges,
                  coloured indicator by alertPriority, project tag via ModuleLink
    - Right panel: PropertyHeader fixed at top (template, status, projectId via ModuleLink,
                   assignee via LabelSelect, alertPriority, dueDate date picker,
                   linkedEquipments via ModuleLink)
                   + scrollable Markdown editor below
  No new layout — ModuleLayout + ResizablePanelGroup
```

---

## biblio-watch (new module)

Scientific research and monitoring module. The local library reuses the `Reference`/`ReferenceCollection` entities from the `references` module. `biblio-watch` adds external source federation and automatic monitoring alerts.

```
Entities:
  WatchAlert       — id, name, keywords (string[]), sources (enum[] PUBMED/ARXIV/HAL/EUROPEPMC),
                     frequency (DAILY/WEEKLY), lastRunAt, nextRunAt, active, owner (User)

Consumes:
  ReferenceQuerySPI    — to check for duplicates before archiving
  (external calls)     — PubMed REST API, arXiv API, HAL API, Europe PMC REST API (backend-side)

Emitted events:
  WatchAlertTriggeredEvent(alertId, alertName, newResultsCount, ownerEmail) → notifications

Exposed SPI:
  BiblioSearchSPI
    - search(query: string, sources: string[], filters: object): Promise<ExternalReferenceDTO[]>  (stateless backend endpoint)
    - archiveToLibrary(externalRef: ExternalReferenceDTO, userEmail: string): Promise<number>  (creates a Reference in references)

UI pattern:
  SectionsLayout with 3 sections:
    - Home:    active WatchAlert alerts + recent results
    - Search:  SearchInput → results in DataCardGrid (DOI, PDF link, archive button)
    - Library: Reference/ReferenceCollection entities from the references module
  WatchAlert create/edit dialog: keywords (tags input), sources (ToggleGroup),
  frequency (ToggleGroup DAILY/WEEKLY)
```

---

## phylogenie — enrichments

```
Entities (addition):
  CharacterTrait   — id, tree (PhyloTree), name, category (MORPHOLOGICAL/MOLECULAR/BEHAVIORAL)
  NodeTrait        — id, node (PhyloNode), trait (CharacterTrait),
                     state (PRESENT/ABSENT/PLESIOMORPHIC/APOMORPHIC)

Note: CharacterTrait + NodeTrait enable cladistic analysis (detection of common ancestors,
      evolutionary innovations — synapomorphies, apomorphies).

PhyloTree (update):
  + drawingMode    : enum CONVENTIONAL/CLADOGRAM/PHENOGRAM (default CONVENTIONAL)

UI pattern (update):
  React Flow Canvas with Framer Motion animations (animated nodes + edges).
  ToggleGroup for drawingMode.
  Side panel: CharacterTrait list + NodeTrait toggles (PRESENT/ABSENT/PLESIOMORPHIC)
  per selected node — SidebarFormBody.
```

---

## reservation — enrichments

```
Reservation: no new fields — the colour is derived on the frontend
              (fixed palette indexed by userId hash).

UI pattern (update):
  ToggleGroup: List view / Calendar view / Timeline view
  Calendar view: hours x days grid, coloured blocks per reservation
                 (colour = palette[hash(reservation.userId) % palette.length])
  Timeline view: horizontal scroll, resources (equipment) as rows,
                 slots as clickable blocks
  Both views share the same existing right-side DetailPanel.
  CalendarQuerySPI used to display adjacent contextual events.
```

---

## gestion-de-plaques — enrichments

```
Well (update):
  + viability      : number?   (0-100, cell viability percentage)
  + condition      : string?   (experimental condition label)

UI pattern (update):
  PlateViewer component: SVG/Canvas grid of wells by format (6/12/24/48/96/384)
    - Colour of each well based on concentration or viability (HSL scale)
    - Click on a well → inline Well form (SidebarFormBody)
    - Hover tooltip: sampleType, condition, concentration, viability
```

---

## suivi-culture-cell — enrichments

```
CellCulture (update):
  + confluencePercent  : number?   (0-100, current confluence state)
  + nextPassageDate    : Date?     (calculated or manually entered)
  + flaskCount         : number?
  + incubatorId        : number?   (→ StorageQuerySPI, incubator location)

MediumChange         — id, culture (CellCulture), date, mediumType (string),
                       volume (number), unit (string), notes, performedBy (User)

Consumes (addition):
  StorageQuerySPI      — to select the incubator (SPI already available)

Emitted events (addition):
  ConfluenceAlertEvent(cultureId, cultureName, confluencePercent, ownerEmail) → notifications
  PassageImminentEvent(cultureId, cultureName, nextPassageDate, ownerEmail)   → notifications
  MediumChangedEvent(cultureId, cultureName, mediumType, ownerEmail)          → notifications (opt)

UI pattern (update):
  Enriched DetailPanel:
    - Radial gauge (RadialProgress, component to create in shared/) for confluencePercent
    - Warning badge if nextPassageDate <= 48h
    - "Flasks" tab: list of cultures filtered by incubatorId via StorageQuerySPI
    - "Media" tab: MediumChange history + add form (SidebarFormBody)
```

---

## gestion-budget — enrichments

```
Budget (update):
  + linkedProjectId      : number?   (→ ProjectQuerySPI, budget linked to a project)
  + categoryBudgetCaps   : Json      (map category → max amount, e.g.: { CONSUMABLE: 5000 })

Consumes (addition):
  ProjectQuerySPI        — to link a budget to a project

Emitted events (addition):
  CategoryBudgetThresholdEvent(budgetId, category, percentUsed, ownerEmail) → notifications

UI pattern (update):
  "Dashboard" tab in the budget page:
    - BarChart (Recharts): actual expenses vs. cap per category
    - shadcn/ui progress bars per cost centre (grants, internal funds, etc.)
    - PDF/CSV report export via createCollectionPage export config
```

---

## gestion-projets — enrichments

```
Experiment (update):
  + kanbanStatus    : enum TODO/IN_PROGRESS/DONE
  Note: if the existing status already covers these states → map to it without a new field.

UI pattern (update):
  ToggleGroup: Table / Kanban / Gantt
  Kanban view: TODO / IN_PROGRESS / DONE columns — drag-and-drop of Experiments
               (@dnd-kit library, per AgDR-0058)
  Gantt view:  horizontal timeline, one row per Experiment,
               blocks between startDate and endDate, coloured by assignee
  Both views reuse the existing DetailPanel.
  No new layout — ToggleGroup + conditional rendering in ModuleLayout.
```
