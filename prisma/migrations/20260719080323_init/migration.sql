-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "avatar" TEXT,
    "company" TEXT,
    "plan" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastLogin" DATETIME,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'active'
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "device" TEXT NOT NULL,
    "browser" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "lastActive" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Vulnerability" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "cveId" TEXT,
    "cvssScore" REAL,
    "affectedAsset" TEXT NOT NULL,
    "discoveredAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "resolvedAt" DATETIME,
    "category" TEXT NOT NULL,
    "tags" TEXT NOT NULL,
    "recommendation" TEXT NOT NULL,
    "references" TEXT NOT NULL,
    "assignee" TEXT,
    "effort" TEXT NOT NULL,
    "impact" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Threat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "sourceIp" TEXT,
    "sourceCountry" TEXT,
    "targetAsset" TEXT NOT NULL,
    "detectedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "attackType" TEXT NOT NULL,
    "confidence" INTEGER NOT NULL,
    "iocCount" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "ScanResult" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "url" TEXT NOT NULL,
    "scanDate" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "duration" INTEGER NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "riskScore" INTEGER NOT NULL,
    "dnsSecEnabled" BOOLEAN NOT NULL,
    "httpsEnabled" BOOLEAN NOT NULL,
    "hasRobotsTxt" BOOLEAN NOT NULL,
    "hasSecurityTxt" BOOLEAN NOT NULL,
    "mixedContent" BOOLEAN NOT NULL,
    "weakPasswordPolicy" BOOLEAN NOT NULL,
    "directoryListing" BOOLEAN NOT NULL,
    "serverInfo" TEXT,
    "aiSummary" TEXT NOT NULL,
    "ssl" TEXT NOT NULL,
    "securityHeaders" TEXT NOT NULL,
    "openPorts" TEXT NOT NULL,
    "technologies" TEXT NOT NULL,
    "cookieAnalysis" TEXT NOT NULL,
    "outdatedLibraries" TEXT NOT NULL,
    "adminPagesExposed" TEXT NOT NULL,
    "recommendations" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
