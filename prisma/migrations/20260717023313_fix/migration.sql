/*
  Warnings:

  - You are about to drop the column `AvatarUrl` on the `User` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "User" DROP COLUMN "AvatarUrl",
ADD COLUMN     "avatarUrl" TEXT;
