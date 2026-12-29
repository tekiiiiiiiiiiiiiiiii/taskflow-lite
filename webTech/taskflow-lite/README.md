# TaskFlow Lite

Kratak opis projekta: Web aplikacija za pregled, pretragu, filtriranje i dodavanje zadataka u MySQL bazu. Potrebni alati: PHP 8.x (PDO, pdo_mysql, mbstring), MySQL/MariaDB i Git.

## Pokretanje

1. Importujte bazu: _mysql -u root < api/database.sql_
2. Pokrenite PHP server iz korena projekta: _php -S localhost:8000_
3. Otvorite aplikaciju na adresi: _http://localhost:8000_

## Struktura

index.html, css/style.css, js/app.js: front-end
data/tasks.json: početni zadaci
api/: PHP API (add_task.php, db.php) i SQL skripta (database.sql)
