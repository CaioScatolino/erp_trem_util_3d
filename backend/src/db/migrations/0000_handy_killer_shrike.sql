CREATE TABLE `filaments` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`brand` varchar(120) NOT NULL,
	`material` varchar(50) NOT NULL,
	`color` varchar(80) NOT NULL,
	`initial_weight_grams` decimal(10,2) NOT NULL,
	`current_weight_grams` decimal(10,2) NOT NULL,
	`price_paid` decimal(10,2) NOT NULL,
	`cost_per_gram` decimal(10,4) NOT NULL,
	`status` enum('ACTIVE','EMPTY') NOT NULL DEFAULT 'ACTIVE',
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `filaments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `supplies` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`unit_cost` decimal(10,4) NOT NULL,
	`stock_quantity` int NOT NULL DEFAULT 0,
	`min_stock_alert` int NOT NULL DEFAULT 10,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `supplies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`sku` varchar(64) NOT NULL,
	`name` varchar(180) NOT NULL,
	`description` text,
	`default_material` varchar(50) NOT NULL DEFAULT 'PLA',
	`weight_per_unit_grams` decimal(10,2) NOT NULL,
	`print_time_seconds` int NOT NULL DEFAULT 0,
	`units_per_plate` int NOT NULL DEFAULT 1,
	`plate_preview_url` varchar(512),
	`labor_and_energy_cost` decimal(10,2) NOT NULL DEFAULT '0.00',
	`suggested_price` decimal(10,2) NOT NULL,
	`central_stock_quantity` int NOT NULL DEFAULT 0,
	`active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_products_sku` UNIQUE(`sku`)
);
--> statement-breakpoint
CREATE TABLE `product_supplies` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`product_id` bigint unsigned NOT NULL,
	`supply_id` bigint unsigned NOT NULL,
	`quantity_per_unit` decimal(10,2) NOT NULL DEFAULT '1.00',
	CONSTRAINT `product_supplies_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_product_supply` UNIQUE(`product_id`,`supply_id`)
);
--> statement-breakpoint
CREATE TABLE `production_orders` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`product_id` bigint unsigned NOT NULL,
	`filament_id` bigint unsigned NOT NULL,
	`plates_printed` int NOT NULL,
	`units_produced` int NOT NULL,
	`total_weight_used_grams` decimal(10,2) NOT NULL,
	`failed_units` int NOT NULL DEFAULT 0,
	`shift` enum('MORNING','AFTERNOON','NIGHT') NOT NULL,
	`total_cost` decimal(10,2) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `production_orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `partner_stores` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`contact_name` varchar(120) NOT NULL,
	`whatsapp_number` varchar(30) NOT NULL,
	`commission_percentage` decimal(5,2) NOT NULL DEFAULT '30.00',
	`address` varchar(255) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `partner_stores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `consignment_inventories` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`store_id` bigint unsigned NOT NULL,
	`product_id` bigint unsigned NOT NULL,
	`quantity_in_store` int NOT NULL DEFAULT 0,
	`last_updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `consignment_inventories_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_consignment_store_product` UNIQUE(`store_id`,`product_id`)
);
--> statement-breakpoint
CREATE TABLE `consignment_settlements` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`store_id` bigint unsigned NOT NULL,
	`items_sold_json` json NOT NULL,
	`items_restocked_json` json NOT NULL,
	`total_gross_value` decimal(10,2) NOT NULL,
	`store_commission_value` decimal(10,2) NOT NULL,
	`net_receivable_value` decimal(10,2) NOT NULL,
	`payment_status` enum('PENDING','PAID') NOT NULL DEFAULT 'PENDING',
	`whatsapp_sent` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `consignment_settlements_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `product_supplies` ADD CONSTRAINT `product_supplies_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `product_supplies` ADD CONSTRAINT `product_supplies_supply_id_supplies_id_fk` FOREIGN KEY (`supply_id`) REFERENCES `supplies`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `production_orders` ADD CONSTRAINT `production_orders_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `production_orders` ADD CONSTRAINT `production_orders_filament_id_filaments_id_fk` FOREIGN KEY (`filament_id`) REFERENCES `filaments`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `consignment_inventories` ADD CONSTRAINT `consignment_inventories_store_id_partner_stores_id_fk` FOREIGN KEY (`store_id`) REFERENCES `partner_stores`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `consignment_inventories` ADD CONSTRAINT `consignment_inventories_product_id_products_id_fk` FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `consignment_settlements` ADD CONSTRAINT `consignment_settlements_store_id_partner_stores_id_fk` FOREIGN KEY (`store_id`) REFERENCES `partner_stores`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_filaments_status` ON `filaments` (`status`);--> statement-breakpoint
CREATE INDEX `idx_filaments_material` ON `filaments` (`material`);--> statement-breakpoint
CREATE INDEX `idx_products_active` ON `products` (`active`);--> statement-breakpoint
CREATE INDEX `idx_production_orders_created_at` ON `production_orders` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_production_orders_product_id` ON `production_orders` (`product_id`);--> statement-breakpoint
CREATE INDEX `idx_partner_stores_active` ON `partner_stores` (`active`);--> statement-breakpoint
CREATE INDEX `idx_settlements_store_id` ON `consignment_settlements` (`store_id`);--> statement-breakpoint
CREATE INDEX `idx_settlements_status` ON `consignment_settlements` (`payment_status`);