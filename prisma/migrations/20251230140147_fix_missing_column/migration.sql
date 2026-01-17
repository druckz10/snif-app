-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'CHANICH',
    "gender" TEXT NOT NULL DEFAULT 'MALE',
    "maxEventsOverride" INTEGER,
    "maxDurationOverride" INTEGER,
    "color" TEXT,
    "shevet" TEXT,
    "canUploadPhotos" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL DEFAULT 'OTHER',
    "location" TEXT NOT NULL DEFAULT 'SNIF',
    "startTime" DATETIME NOT NULL,
    "endTime" DATETIME NOT NULL,
    "creatorId" TEXT NOT NULL,
    "customColor" TEXT,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Event_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SystemSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "isFrozen" BOOLEAN NOT NULL DEFAULT false,
    "maxPeulaDurationMinutes" INTEGER NOT NULL DEFAULT 120,
    "maxEventsPerMadrichPerWeek" INTEGER NOT NULL DEFAULT 3,
    "maxConcurrentEvents" INTEGER NOT NULL DEFAULT 5,
    "snifColor" TEXT NOT NULL DEFAULT '#f97316',
    "staffColor" TEXT NOT NULL DEFAULT '#1e40af',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "userId" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Restriction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "maxHoursPerWeek" INTEGER NOT NULL DEFAULT 5,
    "maxDaysPerWeek" INTEGER NOT NULL DEFAULT 3,
    "minDurationMinutes" INTEGER NOT NULL DEFAULT 30,
    "maxDurationMinutes" INTEGER NOT NULL DEFAULT 180
);

-- CreateTable
CREATE TABLE "CalendarNote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "type" TEXT NOT NULL,
    "content" TEXT,
    "imageUrl" TEXT,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "_UserPartners" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_UserPartners_A_fkey" FOREIGN KEY ("A") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_UserPartners_B_fkey" FOREIGN KEY ("B") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_CollaboratorEvents" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_CollaboratorEvents_A_fkey" FOREIGN KEY ("A") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_CollaboratorEvents_B_fkey" FOREIGN KEY ("B") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "CalendarNote_date_type_key" ON "CalendarNote"("date", "type");

-- CreateIndex
CREATE UNIQUE INDEX "_UserPartners_AB_unique" ON "_UserPartners"("A", "B");

-- CreateIndex
CREATE INDEX "_UserPartners_B_index" ON "_UserPartners"("B");

-- CreateIndex
CREATE UNIQUE INDEX "_CollaboratorEvents_AB_unique" ON "_CollaboratorEvents"("A", "B");

-- CreateIndex
CREATE INDEX "_CollaboratorEvents_B_index" ON "_CollaboratorEvents"("B");
