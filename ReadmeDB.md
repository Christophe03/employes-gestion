## Guide Base de Données MySQL avec NestJS (TypeORM)

Ce document explique comment créer et configurer une base MySQL pour ce backend NestJS, synchroniser le schéma via TypeORM, utiliser des migrations en production et valider l’installation.

### Prérequis
- MySQL 8+ (local ou Docker)
- Node.js 18+

### 1) Créer la base de données MySQL

Option A — SQL direct (MySQL installé localement):
```sql
-- Connexion: mysql -u root -p
CREATE DATABASE IF NOT EXISTS employes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Créer un utilisateur applicatif (exemple):
CREATE USER IF NOT EXISTS 'dev'@'%' IDENTIFIED BY 'dev';
GRANT ALL PRIVILEGES ON employes.* TO 'dev'@'%';
FLUSH PRIVILEGES;
```

Option B — Docker (docker-compose minimal):
```yaml
version: '3.8'
services:
  mysql:
    image: mysql:8
    container_name: mysql_employes
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: employes
      MYSQL_USER: dev
      MYSQL_PASSWORD: dev
    ports:
      - '3306:3306'
    command: [
      '--default-authentication-plugin=mysql_native_password',
      '--character-set-server=utf8mb4',
      '--collation-server=utf8mb4_unicode_ci'
    ]
    volumes:
      - db_data:/var/lib/mysql
volumes:
  db_data:
```
Démarrer: `docker compose up -d`

### 2) Configurer NestJS / TypeORM
Le projet est déjà configuré dans `src/app.module.ts` (MySQL):
- host: `localhost`
- port: `3306`
- username: `dev`
- password: `dev`
- database: `employes`
- autoLoadEntities: `true`
- synchronize: `true` (dev uniquement)

Lancement en dev (création auto des tables):
```bash
npm run start:dev
```

Option (recommandée) via variables d’environnement:
- Créez un `.env` et adaptez `app.module.ts` si vous souhaitez piloter par env.

Exemple `.env` (si vous adoptez `ConfigModule`):
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=dev
DB_PASS=dev
DB_NAME=employes
JWT_SECRET=change_me
NODE_ENV=development
```

Note: En prod, mettez `synchronize: false` et utilisez des migrations.

### 3) Synchronisation (dev) vs Migrations (prod)
- Dev: `synchronize: true` crée/altère les tables d’après les entités (`users`, `employees`).
- Prod: désactivez `synchronize`, et gérez l’évolution via migrations.

Mise en place des migrations (TypeORM 0.3+):
1) Créez `src/typeorm.datasource.ts`:
```ts
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from './users/entities/user.entity';
import { Employee } from './employees/entities/employee.entity';

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  username: process.env.DB_USER || 'dev',
  password: process.env.DB_PASS || 'dev',
  database: process.env.DB_NAME || 'employes',
  entities: [User, Employee],
  migrations: ['dist/migrations/*.js'],
});
```
2) Ajoutez dans `package.json`:
```json
{
  "scripts": {
    "typeorm": "ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js -d src/typeorm.datasource.ts",
    "migration:generate": "npm run typeorm migration:generate -- src/migrations/Init",
    "migration:run": "npm run typeorm migration:run",
    "migration:revert": "npm run typeorm migration:revert"
  }
}
```
3) Générer et exécuter:
```bash
npm run build
npm run migration:generate
npm run migration:run
```
4) En prod, `synchronize: false` et exécuter `migration:run` au déploiement.

### 4) Seed administrateur
Au démarrage, `UsersService.onModuleInit()` crée `admin@demo.com` (mot de passe `admin123`, rôle `admin`) s’il n’existe pas. Le mot de passe est hashé (hooks de l’entité `User`).

### 5) Vérifications
- Connexion DB:
```bash
mysql -h 127.0.0.1 -P 3306 -u dev -pdev -D employes -e "SHOW TABLES;"
```
- Démarrer et vérifier création des tables:
```bash
npm run start:dev
```
- Tester l’authentification:
```bash
curl -i -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.com","password":"admin123"}'
```

### 6) Dépannage
- ER_NO_SUCH_TABLE: activer `synchronize` en dev ou exécuter les migrations.
- Conflit d’index: ne pas cumuler `@Index({ unique: true })` et `unique: true` sur la même colonne.
- Access denied: vérifier identifiants et privilèges MySQL.
- Port 3306 occupé: arrêter les services utilisant déjà MySQL.

### 7) Bonnes pratiques
- `synchronize: true` uniquement en dev; migrations en recette/prod.
- Mots de passe toujours hashés; jamais en clair.
- Sauvegardes régulières et supervision des index.

### 8) Résumé
- Créez la base `employes` + utilisateur `dev/dev`.
- Démarrez l’app pour créer les tables automatiquement (dev) ou exécutez les migrations (prod).
- Seed admin automatique si absent.
