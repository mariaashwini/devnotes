-- Runs once, when the MariaDB container starts with an empty volume.
-- The image has already created the devnotes database and user by then.
-- e2e tests use this separate database so they never touch development data.
CREATE DATABASE IF NOT EXISTS devnotes_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON devnotes_test.* TO 'devnotes'@'%';
