/*
  Warnings:

  - You are about to drop the column `body` on the `ads` table. All the data in the column will be lost.
  - You are about to drop the column `image_url` on the `ads` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `ads` table. All the data in the column will be lost.
  - You are about to drop the column `target_id` on the `ads` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ads" DROP COLUMN "body",
DROP COLUMN "image_url",
DROP COLUMN "is_active",
DROP COLUMN "target_id",
ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "image" TEXT,
ADD COLUMN     "text" TEXT;
