-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "loan_id" TEXT;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_loan_id_fkey" FOREIGN KEY ("loan_id") REFERENCES "Loan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
