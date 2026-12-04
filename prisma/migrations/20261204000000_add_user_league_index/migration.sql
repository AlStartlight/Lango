-- CreateIndex
CREATE INDEX "User_role_xpPoints_createdAt_idx" ON "User"("role", "xpPoints" DESC, "createdAt");
