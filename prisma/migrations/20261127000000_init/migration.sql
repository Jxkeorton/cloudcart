BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[users] (
    [id] NVARCHAR(30) NOT NULL,
    [email] NVARCHAR(320) NOT NULL,
    [name] NVARCHAR(200),
    [password_hash] NVARCHAR(255),
    [is_admin] BIT NOT NULL CONSTRAINT [users_is_admin_df] DEFAULT 0,
    [mfa_secret] NVARCHAR(512),
    [mfa_enabled] BIT NOT NULL CONSTRAINT [users_mfa_enabled_df] DEFAULT 0,
    [created_at] DATETIME2 NOT NULL CONSTRAINT [users_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [users_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [users_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[accounts] (
    [provider] NVARCHAR(50) NOT NULL,
    [provider_account_id] NVARCHAR(255) NOT NULL,
    [user_id] NVARCHAR(30) NOT NULL,
    CONSTRAINT [accounts_pkey] PRIMARY KEY CLUSTERED ([provider],[provider_account_id])
);

-- CreateTable
CREATE TABLE [dbo].[categories] (
    [id] NVARCHAR(30) NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [slug] NVARCHAR(100) NOT NULL,
    CONSTRAINT [categories_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [categories_slug_key] UNIQUE NONCLUSTERED ([slug])
);

-- CreateTable
CREATE TABLE [dbo].[products] (
    [id] NVARCHAR(30) NOT NULL,
    [slug] NVARCHAR(120) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [description] NVARCHAR(2000) NOT NULL,
    [price_pence] INT NOT NULL,
    [category_id] NVARCHAR(30) NOT NULL,
    [image_url] NVARCHAR(500) NOT NULL,
    [created_at] DATETIME2 NOT NULL CONSTRAINT [products_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [products_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [products_slug_key] UNIQUE NONCLUSTERED ([slug])
);

-- CreateTable
CREATE TABLE [dbo].[inventory] (
    [product_id] NVARCHAR(30) NOT NULL,
    [stock] INT NOT NULL,
    [updated_at] DATETIME2 NOT NULL CONSTRAINT [inventory_updated_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [inventory_pkey] PRIMARY KEY CLUSTERED ([product_id])
);

-- CreateTable
CREATE TABLE [dbo].[orders] (
    [id] NVARCHAR(30) NOT NULL,
    [user_id] NVARCHAR(30),
    [stripe_session_id] NVARCHAR(255) NOT NULL,
    [status] NVARCHAR(30) NOT NULL,
    [total_pence] INT NOT NULL,
    [email] NVARCHAR(320),
    [shipping_name] NVARCHAR(200),
    [shipping_line1] NVARCHAR(200),
    [shipping_line2] NVARCHAR(200),
    [shipping_city] NVARCHAR(100),
    [shipping_postcode] NVARCHAR(20),
    [shipping_country] NVARCHAR(2),
    [created_at] DATETIME2 NOT NULL CONSTRAINT [orders_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    [updated_at] DATETIME2 NOT NULL CONSTRAINT [orders_updated_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [orders_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [orders_stripe_session_id_key] UNIQUE NONCLUSTERED ([stripe_session_id])
);

-- CreateTable
CREATE TABLE [dbo].[order_items] (
    [id] NVARCHAR(30) NOT NULL,
    [order_id] NVARCHAR(30) NOT NULL,
    [product_id] NVARCHAR(30) NOT NULL,
    [name_snapshot] NVARCHAR(200) NOT NULL,
    [unit_price_pence] INT NOT NULL,
    [quantity] INT NOT NULL,
    CONSTRAINT [order_items_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[order_status_history] (
    [id] NVARCHAR(30) NOT NULL,
    [order_id] NVARCHAR(30) NOT NULL,
    [status] NVARCHAR(30) NOT NULL,
    [changed_at] DATETIME2 NOT NULL CONSTRAINT [order_status_history_changed_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [order_status_history_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[payments] (
    [id] NVARCHAR(30) NOT NULL,
    [order_id] NVARCHAR(30) NOT NULL,
    [provider] NVARCHAR(30) NOT NULL,
    [method] NVARCHAR(30) NOT NULL,
    [amount_pence] INT NOT NULL,
    [status] NVARCHAR(30) NOT NULL,
    [stripe_payment_intent] NVARCHAR(255),
    [created_at] DATETIME2 NOT NULL CONSTRAINT [payments_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [payments_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[wishlist_items] (
    [user_id] NVARCHAR(30) NOT NULL,
    [product_id] NVARCHAR(30) NOT NULL,
    [created_at] DATETIME2 NOT NULL CONSTRAINT [wishlist_items_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [wishlist_items_pkey] PRIMARY KEY CLUSTERED ([user_id],[product_id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [accounts_user_id_idx] ON [dbo].[accounts]([user_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [products_category_id_idx] ON [dbo].[products]([category_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [orders_user_id_idx] ON [dbo].[orders]([user_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [order_items_order_id_idx] ON [dbo].[order_items]([order_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [order_status_history_order_id_idx] ON [dbo].[order_status_history]([order_id]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [payments_order_id_idx] ON [dbo].[payments]([order_id]);

-- AddForeignKey
ALTER TABLE [dbo].[accounts] ADD CONSTRAINT [accounts_user_id_fkey] FOREIGN KEY ([user_id]) REFERENCES [dbo].[users]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[products] ADD CONSTRAINT [products_category_id_fkey] FOREIGN KEY ([category_id]) REFERENCES [dbo].[categories]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[inventory] ADD CONSTRAINT [inventory_product_id_fkey] FOREIGN KEY ([product_id]) REFERENCES [dbo].[products]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[orders] ADD CONSTRAINT [orders_user_id_fkey] FOREIGN KEY ([user_id]) REFERENCES [dbo].[users]([id]) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[order_items] ADD CONSTRAINT [order_items_order_id_fkey] FOREIGN KEY ([order_id]) REFERENCES [dbo].[orders]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[order_items] ADD CONSTRAINT [order_items_product_id_fkey] FOREIGN KEY ([product_id]) REFERENCES [dbo].[products]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[order_status_history] ADD CONSTRAINT [order_status_history_order_id_fkey] FOREIGN KEY ([order_id]) REFERENCES [dbo].[orders]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[payments] ADD CONSTRAINT [payments_order_id_fkey] FOREIGN KEY ([order_id]) REFERENCES [dbo].[orders]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[wishlist_items] ADD CONSTRAINT [wishlist_items_user_id_fkey] FOREIGN KEY ([user_id]) REFERENCES [dbo].[users]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[wishlist_items] ADD CONSTRAINT [wishlist_items_product_id_fkey] FOREIGN KEY ([product_id]) REFERENCES [dbo].[products]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
