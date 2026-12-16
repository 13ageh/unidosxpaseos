-- Ejecutar UNA sola vez en phpMyAdmin (haz un respaldo antes)
-- Permisos del staff. NULL = todos los permisos (así funcionaba hasta ahora).
ALTER TABLE users ADD COLUMN permissions VARCHAR(255) NULL;
