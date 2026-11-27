BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[users] ADD [mfa_last_step] INT;

-- CreateTable
CREATE TABLE [dbo].[auth_attempts] (
    [id] INT NOT NULL IDENTITY(1,1),
    [key] NVARCHAR(64) NOT NULL,
    [created_at] DATETIME2 NOT NULL CONSTRAINT [auth_attempts_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [auth_attempts_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [auth_attempts_key_created_at_idx] ON [dbo].[auth_attempts]([key], [created_at]);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
