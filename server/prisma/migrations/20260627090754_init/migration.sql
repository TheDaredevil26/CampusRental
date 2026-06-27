-- CreateEnum
CREATE TYPE "Category" AS ENUM ('heavy_electronics', 'light_electronics', 'stationery', 'miscellaneous');

-- CreateEnum
CREATE TYPE "RentalStatus" AS ENUM ('requested', 'confirmed', 'handed_off', 'active', 'return_pending', 'completed', 'expired', 'disputed', 'resolved', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'ESCROW_HELD', 'ESCROW_RELEASED');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('rent', 'deposit', 'deposit_refund', 'penalty');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('lender', 'taker');

-- CreateTable
CREATE TABLE "institutions" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email_domain" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "institutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "personal_email" TEXT NOT NULL,
    "college_email" TEXT,
    "institution_id" UUID,
    "name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "grad_year" INTEGER NOT NULL,
    "college_verified" BOOLEAN NOT NULL DEFAULT false,
    "lender_score" DECIMAL(3,2),
    "taker_score" DECIMAL(3,2),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "listings" (
    "id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "Category" NOT NULL,
    "declared_value" DECIMAL(10,2) NOT NULL,
    "rent_price" DECIMAL(10,2) NOT NULL,
    "rent_unit" TEXT NOT NULL DEFAULT 'per_day',
    "availability_from" TIMESTAMPTZ NOT NULL,
    "availability_to" TIMESTAMPTZ NOT NULL,
    "can_handoff_in" INTEGER,
    "constraints" TEXT,
    "photos" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rentals" (
    "id" UUID NOT NULL,
    "listing_id" UUID NOT NULL,
    "taker_id" UUID NOT NULL,
    "lender_id" UUID NOT NULL,
    "status" "RentalStatus" NOT NULL DEFAULT 'requested',
    "requested_from" TIMESTAMPTZ NOT NULL,
    "requested_to" TIMESTAMPTZ NOT NULL,
    "actual_handoff" TIMESTAMPTZ,
    "actual_return" TIMESTAMPTZ,
    "deposit_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "rent_amount" DECIMAL(10,2) NOT NULL,
    "penalty_amount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "handoff_qr_token" TEXT,
    "return_qr_token" TEXT,
    "deposit_released" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rentals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_transactions" (
    "id" UUID NOT NULL,
    "rental_id" UUID NOT NULL,
    "payer_id" UUID NOT NULL,
    "payee_id" UUID NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "type" "TransactionType" NOT NULL,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "upi_ref" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "rental_id" UUID NOT NULL,
    "reviewer_id" UUID NOT NULL,
    "reviewee_id" UUID NOT NULL,
    "role" "UserRole" NOT NULL,
    "score" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "institutions_email_domain_key" ON "institutions"("email_domain");

-- CreateIndex
CREATE UNIQUE INDEX "users_personal_email_key" ON "users"("personal_email");

-- CreateIndex
CREATE UNIQUE INDEX "users_college_email_key" ON "users"("college_email");

-- CreateIndex
CREATE INDEX "listings_title_description_idx" ON "listings"("title", "description");

-- CreateIndex
CREATE UNIQUE INDEX "rentals_handoff_qr_token_key" ON "rentals"("handoff_qr_token");

-- CreateIndex
CREATE UNIQUE INDEX "rentals_return_qr_token_key" ON "rentals"("return_qr_token");

-- CreateIndex
CREATE UNIQUE INDEX "reviews_rental_id_reviewer_id_key" ON "reviews"("rental_id", "reviewer_id");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "listings" ADD CONSTRAINT "listings_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rentals" ADD CONSTRAINT "rentals_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "listings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rentals" ADD CONSTRAINT "rentals_taker_id_fkey" FOREIGN KEY ("taker_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rentals" ADD CONSTRAINT "rentals_lender_id_fkey" FOREIGN KEY ("lender_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_rental_id_fkey" FOREIGN KEY ("rental_id") REFERENCES "rentals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_payer_id_fkey" FOREIGN KEY ("payer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_transactions" ADD CONSTRAINT "ledger_transactions_payee_id_fkey" FOREIGN KEY ("payee_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_reviewee_id_fkey" FOREIGN KEY ("reviewee_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
