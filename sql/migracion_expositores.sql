-- Ejecutar UNA sola vez en phpMyAdmin (haz un respaldo antes)

-- Permite el rol 'expositor' (funciona si la columna era ENUM o texto)
ALTER TABLE users MODIFY role VARCHAR(20) NOT NULL DEFAULT 'vecino';

-- Un evento con cuota es un bazar abierto a expositores
ALTER TABLE events
  ADD COLUMN fee DECIMAL(10,2) NULL,
  ADD COLUMN payment_deadline DATE NULL;

CREATE TABLE bazar_payments (
  id CHAR(36) PRIMARY KEY,
  event_id VARCHAR(50) NOT NULL,
  event_title VARCHAR(255) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  user_name VARCHAR(255) NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'iniciado',
  mp_payment_id VARCHAR(40) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY un_pago_por_bazar (user_id, event_id)
);
