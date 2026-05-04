CREATE TABLE `pastes` (
	`id` text PRIMARY KEY NOT NULL,
	`encrypted_content` text NOT NULL,
	`iv` text NOT NULL,
	`salt` text,
	`password_hash` text,
	`ttl_seconds` integer NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`fingerprint` text
);
