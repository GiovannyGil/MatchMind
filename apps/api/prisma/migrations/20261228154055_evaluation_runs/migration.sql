-- CreateTable
CREATE TABLE "EvaluationRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "competitionKey" TEXT,
    "modelName" TEXT NOT NULL,
    "modelVersion" TEXT NOT NULL,
    "modelType" TEXT NOT NULL,
    "parameters" JSONB,
    "metrics" JSONB NOT NULL,
    "segments" JSONB,
    "sampleSize" INTEGER NOT NULL DEFAULT 0,
    "datasetRef" TEXT,
    "periodFrom" DATETIME,
    "periodTo" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "EvaluationRun_createdAt_idx" ON "EvaluationRun"("createdAt");

-- CreateIndex
CREATE INDEX "EvaluationRun_modelName_modelVersion_idx" ON "EvaluationRun"("modelName", "modelVersion");
