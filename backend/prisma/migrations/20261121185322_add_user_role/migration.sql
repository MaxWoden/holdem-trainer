-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('PLAYER', 'MANAGER', 'ADMIN');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'PLAYER';
