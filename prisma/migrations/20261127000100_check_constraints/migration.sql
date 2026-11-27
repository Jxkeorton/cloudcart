-- Rules the database enforces itself, whatever the application does.
-- Prisma cannot describe CHECK constraints in the schema, so this migration is written by hand.

-- Stock can never go negative, even if two purchases race each other.
ALTER TABLE [dbo].[inventory] ADD CONSTRAINT [inventory_stock_check] CHECK ([stock] >= 0);

ALTER TABLE [dbo].[products] ADD CONSTRAINT [products_price_check] CHECK ([price_pence] >= 0);

ALTER TABLE [dbo].[order_items] ADD CONSTRAINT [order_items_quantity_check] CHECK ([quantity] > 0);
