-- CreateEnum
CREATE TYPE "BookingType" AS ENUM ('WORKSHOP', 'MOBILE', 'EMERGENCY');

-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('REQUESTED', 'ACCEPTED', 'SCHEDULED', 'MECHANIC_EN_ROUTE', 'IN_SERVICE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "MechanicStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED');

-- CreateTable
CREATE TABLE "mechanics" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shopName" TEXT,
    "bio" TEXT,
    "phone" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "serviceRadius" INTEGER NOT NULL DEFAULT 20,
    "status" "MechanicStatus" NOT NULL DEFAULT 'PENDING',
    "yearsExperience" INTEGER NOT NULL DEFAULT 0,
    "avatarUrl" TEXT,
    "offersMobile" BOOLEAN NOT NULL DEFAULT false,
    "offersEmergency" BOOLEAN NOT NULL DEFAULT false,
    "supportedBrands" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mechanics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mechanic_services" (
    "id" TEXT NOT NULL,
    "mechanicId" TEXT NOT NULL,
    "nameFa" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(12,2),
    "durationMin" INTEGER NOT NULL DEFAULT 60,

    CONSTRAINT "mechanic_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "time_slots" (
    "id" TEXT NOT NULL,
    "mechanicId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isBooked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "time_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mechanic_bookings" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "mechanicId" TEXT NOT NULL,
    "slotId" TEXT,
    "type" "BookingType" NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'REQUESTED',
    "vehicleId" TEXT,
    "issueDesc" TEXT NOT NULL,
    "address" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "agreedPrice" DECIMAL(12,2),
    "notes" TEXT,
    "scheduledAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mechanic_bookings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mechanics_userId_key" ON "mechanics"("userId");

-- CreateIndex
CREATE INDEX "mechanics_city_idx" ON "mechanics"("city");

-- CreateIndex
CREATE INDEX "mechanics_status_idx" ON "mechanics"("status");

-- CreateIndex
CREATE INDEX "mechanic_services_mechanicId_idx" ON "mechanic_services"("mechanicId");

-- CreateIndex
CREATE INDEX "time_slots_mechanicId_date_idx" ON "time_slots"("mechanicId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "mechanic_bookings_slotId_key" ON "mechanic_bookings"("slotId");

-- CreateIndex
CREATE INDEX "mechanic_bookings_customerId_idx" ON "mechanic_bookings"("customerId");

-- CreateIndex
CREATE INDEX "mechanic_bookings_mechanicId_idx" ON "mechanic_bookings"("mechanicId");

-- CreateIndex
CREATE INDEX "mechanic_bookings_status_idx" ON "mechanic_bookings"("status");

-- AddForeignKey
ALTER TABLE "mechanics" ADD CONSTRAINT "mechanics_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mechanic_services" ADD CONSTRAINT "mechanic_services_mechanicId_fkey" FOREIGN KEY ("mechanicId") REFERENCES "mechanics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_slots" ADD CONSTRAINT "time_slots_mechanicId_fkey" FOREIGN KEY ("mechanicId") REFERENCES "mechanics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mechanic_bookings" ADD CONSTRAINT "mechanic_bookings_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mechanic_bookings" ADD CONSTRAINT "mechanic_bookings_mechanicId_fkey" FOREIGN KEY ("mechanicId") REFERENCES "mechanics"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mechanic_bookings" ADD CONSTRAINT "mechanic_bookings_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "time_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;
