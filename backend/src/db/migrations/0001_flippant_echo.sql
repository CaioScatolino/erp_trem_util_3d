CREATE TABLE `seasonal_events` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL,
	`event_date` varchar(10) NOT NULL,
	`lead_time_days` int NOT NULL DEFAULT 21,
	`suggested_products` json NOT NULL,
	`notes` varchar(255),
	`active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `seasonal_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trend_cost_profiles` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`name` varchar(120) NOT NULL DEFAULT 'Bambu Lab A1 Mini (Padrão)',
	`printer_model` varchar(120) NOT NULL DEFAULT 'Bambu Lab A1 Mini',
	`printer_power_watts` int NOT NULL DEFAULT 150,
	`filament_cost_per_kg` decimal(10,2) NOT NULL DEFAULT '95.00',
	`kwh_cost` decimal(10,4) NOT NULL DEFAULT '0.9500',
	`packaging_cost` decimal(10,2) NOT NULL DEFAULT '2.50',
	`tax_regime` enum('CPF','MEI') NOT NULL DEFAULT 'MEI',
	`shopee_commission_pct` decimal(5,2) NOT NULL DEFAULT '20.00',
	`shopee_fixed_fee` decimal(10,2) NOT NULL DEFAULT '4.00',
	`ml_commission_pct` decimal(5,2) NOT NULL DEFAULT '16.50',
	`ml_fixed_fee` decimal(10,2) NOT NULL DEFAULT '6.00',
	`optional_tax_pct` decimal(5,2) NOT NULL DEFAULT '0.00',
	`is_default` boolean NOT NULL DEFAULT true,
	`updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trend_cost_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trend_keywords` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`term` varchar(220) NOT NULL,
	`seed` varchar(120) NOT NULL,
	`source` varchar(50) NOT NULL DEFAULT 'GOOGLE_AUTOCOMPLETE',
	`is_new` boolean NOT NULL DEFAULT true,
	`active` boolean NOT NULL DEFAULT true,
	`first_seen_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`last_seen_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `trend_keywords_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_trend_keywords_term` UNIQUE(`term`)
);
--> statement-breakpoint
CREATE TABLE `trend_market_snapshots` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`keyword_id` bigint unsigned NOT NULL,
	`snapshot_date` varchar(10) NOT NULL,
	`provider` varchar(40) NOT NULL DEFAULT 'HYBRID',
	`listings_count` int NOT NULL DEFAULT 0,
	`total_sales` int NOT NULL DEFAULT 0,
	`sales_delta_24h` int NOT NULL DEFAULT 0,
	`strong_listings_count` int NOT NULL DEFAULT 0,
	`typical_price` decimal(10,2) NOT NULL DEFAULT '0.00',
	`ip_risk` boolean NOT NULL DEFAULT false,
	`ip_risk_terms` json NOT NULL,
	`opportunity_score` int NOT NULL DEFAULT 0,
	`leader_title` varchar(255),
	`leader_url` varchar(600),
	`leader_price` decimal(10,2),
	`leader_sales` int NOT NULL DEFAULT 0,
	`leader_marketplace` varchar(40),
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `trend_market_snapshots_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_trend_snapshot_keyword_date` UNIQUE(`keyword_id`,`snapshot_date`)
);
--> statement-breakpoint
CREATE TABLE `watched_product_snapshots` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`watched_product_id` bigint unsigned NOT NULL,
	`snapshot_date` varchar(10) NOT NULL,
	`price` decimal(10,2) NOT NULL,
	`sales_count` int NOT NULL DEFAULT 0,
	`sales_delta` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `watched_product_snapshots_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_watched_snapshot_product_date` UNIQUE(`watched_product_id`,`snapshot_date`)
);
--> statement-breakpoint
CREATE TABLE `watched_products` (
	`id` bigint unsigned AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`marketplace` enum('SHOPEE','MERCADO_LIVRE','OTHER') NOT NULL DEFAULT 'SHOPEE',
	`product_url` varchar(700),
	`external_id` varchar(120),
	`current_price` decimal(10,2) NOT NULL,
	`current_sales` int NOT NULL DEFAULT 0,
	`daily_sales_velocity` decimal(10,2) NOT NULL DEFAULT '0.00',
	`rating` decimal(3,2),
	`reviews_count` int NOT NULL DEFAULT 0,
	`estimated_weight_grams` decimal(10,2),
	`estimated_print_minutes` int,
	`estimated_net_profit` decimal(10,2),
	`estimated_profit_per_hour` decimal(10,2),
	`active` boolean NOT NULL DEFAULT true,
	`last_checked_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `watched_products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `trend_market_snapshots` ADD CONSTRAINT `trend_market_snapshots_keyword_id_trend_keywords_id_fk` FOREIGN KEY (`keyword_id`) REFERENCES `trend_keywords`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `watched_product_snapshots` ADD CONSTRAINT `fk_watched_snap_product` FOREIGN KEY (`watched_product_id`) REFERENCES `watched_products`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `idx_seasonal_events_date` ON `seasonal_events` (`event_date`);--> statement-breakpoint
CREATE INDEX `idx_trend_keywords_is_new` ON `trend_keywords` (`is_new`);--> statement-breakpoint
CREATE INDEX `idx_trend_keywords_seed` ON `trend_keywords` (`seed`);--> statement-breakpoint
CREATE INDEX `idx_trend_snapshots_date_score` ON `trend_market_snapshots` (`snapshot_date`,`opportunity_score`);--> statement-breakpoint
CREATE INDEX `idx_watched_products_active` ON `watched_products` (`active`);