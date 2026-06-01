ALTER TABLE "expenses" ADD COLUMN "type" varchar(10) DEFAULT 'expense' NOT NULL;
ALTER TABLE "expenses" ALTER COLUMN "categoryId" DROP NOT NULL;
