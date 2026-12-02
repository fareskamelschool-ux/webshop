CREATE TABLE `session` (
  `id` varchar(255) NOT NULL PRIMARY KEY,
  `userId` int NOT NULL,  -- Removed (11)
  `created` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `users` (
    `id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `email` varchar(255) NOT NULL UNIQUE,
    `password` varchar(255) NOT NULL,
    `created` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `customer` (
    `customer_id` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `email` varchar(255) NOT NULL UNIQUE,
    `password_hash` varchar(255) NOT NULL,
    `name` varchar(255) NOT NULL,
    `achternaam` varchar(255) NOT NULL,
    `straatnaam` varchar(255) NOT NULL,
    `huisnummer` varchar(20) NOT NULL,
    `postcode` varchar(20) NOT NULL,
    `created` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


ALTER TABLE customer
ADD COLUMN loyalty_points INT NOT NULL DEFAULT 0;

ALTER TABLE orders
ADD COLUMN loyalty_points_earned INT NOT NULL DEFAULT 0;
