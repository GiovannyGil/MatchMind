/*
  Warnings:

  - Added the required column `key` to the `Provider` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "AnalysisJob" ADD COLUMN "availableAt" DATETIME;

-- AlterTable
ALTER TABLE "Fixture" ADD COLUMN "round" TEXT;
ALTER TABLE "Fixture" ADD COLUMN "sourceUrl" TEXT;

-- CreateTable
CREATE TABLE "AiExplanation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "analysisJobId" TEXT NOT NULL,
    "predictionId" TEXT,
    "model" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "validation" JSONB,
    "durationMs" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiExplanation_analysisJobId_fkey" FOREIGN KEY ("analysisJobId") REFERENCES "AnalysisJob" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AiExplanation_predictionId_fkey" FOREIGN KEY ("predictionId") REFERENCES "Prediction" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IngestionRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "providerId" TEXT,
    "providerKey" TEXT NOT NULL,
    "mode" TEXT NOT NULL DEFAULT 'FULL',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "parameters" JSONB,
    "filesProcessed" INTEGER NOT NULL DEFAULT 0,
    "competitionsCount" INTEGER NOT NULL DEFAULT 0,
    "seasonsCount" INTEGER NOT NULL DEFAULT 0,
    "teamsCount" INTEGER NOT NULL DEFAULT 0,
    "matchesRead" INTEGER NOT NULL DEFAULT 0,
    "matchesFinished" INTEGER NOT NULL DEFAULT 0,
    "matchesScheduled" INTEGER NOT NULL DEFAULT 0,
    "recordsInserted" INTEGER NOT NULL DEFAULT 0,
    "recordsUpdated" INTEGER NOT NULL DEFAULT 0,
    "recordsSkipped" INTEGER NOT NULL DEFAULT 0,
    "recordsFailed" INTEGER NOT NULL DEFAULT 0,
    "issuesCount" INTEGER NOT NULL DEFAULT 0,
    "summary" JSONB,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "durationMs" INTEGER,
    "requestedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" DATETIME,
    "finishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "IngestionRun_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "Provider" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "IngestionError" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "runId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "details" JSONB,
    "sourceRef" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IngestionError_runId_fkey" FOREIGN KEY ("runId") REFERENCES "IngestionRun" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Prediction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fixtureId" TEXT NOT NULL,
    "modelVersionId" TEXT NOT NULL,
    "analysisJobId" TEXT,
    "predictionCutoff" DATETIME NOT NULL,
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "probabilities" JSONB NOT NULL,
    "featureSetVersion" TEXT,
    "dataQuality" JSONB,
    "assumptions" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Prediction_fixtureId_fkey" FOREIGN KEY ("fixtureId") REFERENCES "Fixture" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Prediction_modelVersionId_fkey" FOREIGN KEY ("modelVersionId") REFERENCES "ModelVersion" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Prediction_analysisJobId_fkey" FOREIGN KEY ("analysisJobId") REFERENCES "AnalysisJob" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Prediction" ("assumptions", "createdAt", "dataQuality", "featureSetVersion", "fixtureId", "generatedAt", "id", "modelVersionId", "predictionCutoff", "probabilities") SELECT "assumptions", "createdAt", "dataQuality", "featureSetVersion", "fixtureId", "generatedAt", "id", "modelVersionId", "predictionCutoff", "probabilities" FROM "Prediction";
DROP TABLE "Prediction";
ALTER TABLE "new_Prediction" RENAME TO "Prediction";
CREATE UNIQUE INDEX "Prediction_analysisJobId_key" ON "Prediction"("analysisJobId");
CREATE INDEX "Prediction_fixtureId_predictionCutoff_idx" ON "Prediction"("fixtureId", "predictionCutoff");
CREATE INDEX "Prediction_modelVersionId_idx" ON "Prediction"("modelVersionId");
CREATE TABLE "new_Provider" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT,
    "description" TEXT,
    "homepageUrl" TEXT,
    "license" TEXT,
    "termsUrl" TEXT,
    "commercialUseAllowed" BOOLEAN,
    "mlTrainingAllowed" BOOLEAN,
    "redistributionAllowed" BOOLEAN,
    "decision" TEXT NOT NULL DEFAULT 'NEEDS_REVIEW',
    "reviewedAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastCheckedAt" DATETIME,
    "lastCheckOk" BOOLEAN,
    "lastCheckMessage" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Provider" ("commercialUseAllowed", "createdAt", "decision", "homepageUrl", "id", "isActive", "kind", "license", "mlTrainingAllowed", "name", "redistributionAllowed", "reviewedAt", "termsUrl", "updatedAt") SELECT "commercialUseAllowed", "createdAt", "decision", "homepageUrl", "id", "isActive", "kind", "license", "mlTrainingAllowed", "name", "redistributionAllowed", "reviewedAt", "termsUrl", "updatedAt" FROM "Provider";
DROP TABLE "Provider";
ALTER TABLE "new_Provider" RENAME TO "Provider";
CREATE UNIQUE INDEX "Provider_key_key" ON "Provider"("key");
CREATE UNIQUE INDEX "Provider_name_key" ON "Provider"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "AiExplanation_analysisJobId_createdAt_idx" ON "AiExplanation"("analysisJobId", "createdAt");

-- CreateIndex
CREATE INDEX "IngestionRun_createdAt_idx" ON "IngestionRun"("createdAt");

-- CreateIndex
CREATE INDEX "IngestionRun_status_idx" ON "IngestionRun"("status");

-- CreateIndex
CREATE INDEX "IngestionRun_providerKey_idx" ON "IngestionRun"("providerKey");

-- CreateIndex
CREATE INDEX "IngestionError_runId_idx" ON "IngestionError"("runId");

-- CreateIndex
CREATE INDEX "AnalysisJob_status_availableAt_idx" ON "AnalysisJob"("status", "availableAt");

-- CreateIndex
CREATE INDEX "Fixture_status_scheduledAt_idx" ON "Fixture"("status", "scheduledAt");
