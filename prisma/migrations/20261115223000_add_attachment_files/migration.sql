-- CreateTable
CREATE TABLE "attachment_files" (
    "key" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "attachment_files_pkey" PRIMARY KEY ("key")
);