-- AlterTable: CellCount - ajout chambre de comptage et bactéries
ALTER TABLE "cell_counts" ADD COLUMN "bacteria" BIGINT;
ALTER TABLE "cell_counts" ADD COLUMN "chamberType" VARCHAR(20);

-- AlterTable: NotebookEntry - ajout lien SOP
ALTER TABLE "notebook_entries" ADD COLUMN "sopId" BIGINT;
