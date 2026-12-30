CREATE USER IF NOT EXISTS 'jontro_app'@'%' IDENTIFIED BY 'change_this_password';
GRANT SELECT, INSERT, UPDATE, DELETE ON ecommerce_db.* TO 'jontro_app'@'%';
FLUSH PRIVILEGES;
