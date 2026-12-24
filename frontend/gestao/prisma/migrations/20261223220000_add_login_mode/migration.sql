-- CreateEnum
CREATE TYPE "LoginMode" AS ENUM ('portal', 'direct');

-- AlterTable
ALTER TABLE "platform_settings" ADD COLUMN     "loginMode" "LoginMode" NOT NULL DEFAULT 'portal';
