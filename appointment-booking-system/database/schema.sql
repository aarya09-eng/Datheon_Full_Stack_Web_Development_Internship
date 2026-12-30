CREATE DATABASE IF NOT EXISTS appointment_booking;
USE appointment_booking;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
);

CREATE TABLE IF NOT EXISTS slots (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slot_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_slot_datetime (slot_date, start_time),
  CONSTRAINT chk_slot_time CHECK (end_time > start_time)
);

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference_code CHAR(12) NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  slot_id BIGINT UNSIGNED NOT NULL,
  status ENUM('CONFIRMED', 'CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at TIMESTAMP NULL DEFAULT NULL,

  active_slot_id BIGINT UNSIGNED
    GENERATED ALWAYS AS (
      CASE WHEN status = 'CONFIRMED' THEN slot_id ELSE NULL END
    ) STORED,

  UNIQUE KEY uq_booking_reference (reference_code),
  UNIQUE KEY uq_one_active_booking_per_slot (active_slot_id),
  KEY idx_booking_user (user_id),
  CONSTRAINT fk_booking_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_booking_slot FOREIGN KEY (slot_id) REFERENCES slots(id)
);
