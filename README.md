## Employés Gestion – Backend NestJS (MySQL + TypeORM)

Backend NestJS pour la gestion des employés, avec utilisateurs, authentification JWT (30 min), audit des actions et seed admin automatique.

### Prérequis
- Node.js 18+
- MySQL 8+

### Installation
```bash
npm install
```

### Configuration base de données
Le projet utilise MySQL. Par défaut, la configuration est dans `src/app.module.ts`:
- host: `localhost`
- port: `3306`
- username: `dev`
- password: `dev`
- database: `employes`
- synchronize: `true` (dev)

Créer la base si elle n’existe pas:
```sql
CREATE DATABASE IF NOT EXISTS employes CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Variables d’environnement utiles:
- `JWT_SECRET` (sinon défaut `JWT_SECRET_DEMO`)
- `NODE_ENV` (`development` active synchronize)

### Lancer l’application
```bash
npm run start:dev
```
Au premier lancement, les tables sont créées automatiquement (TypeORM synchronize) et un admin est seedé si absent.

### Authentification
- JWT avec expiration 30 minutes.
- À l’expiration, le token n’est plus valide et l’utilisateur est déconnecté (401 sur routes protégées).

Endpoint login:
```
POST /auth/login
Body: { "email": string, "password": string }
Réponse: { accessToken: string, expiresIn: 1800 }
```

Pour protéger une route, utiliser `JwtAuthGuard`.

### Audit applicatif
Les entités incluent des champs d’audit:
- `dateCreation` (CreateDateColumn)
- `dateModification` (UpdateDateColumn)
- `dateSuppression` (DeleteDateColumn, soft delete)
- `creerPar`, `modifierPar`, `supprimerPar` (UUID utilisateur)

Le contrôleur attend éventuellement l’ID de l’utilisateur acteur via l’en-tête `x-user-id`.

---

## Schéma de base de données

### Diagramme (conceptuel)
```mermaid
erDiagram
  User {
    uuid id PK
    varchar(255) email "UNIQUE"
    varchar(255) motDePasse
    enum role "admin|user" DEFAULT "user"
    datetime dateCreation
    datetime dateModification
    datetime dateSuppression "nullable (soft delete)"
    uuid creerPar "nullable"
    uuid modifierPar "nullable"
    uuid supprimerPar "nullable"
  }

  Employee {
    uuid id PK
    varchar(150) firstName
    varchar(150) lastName
    varchar(255) email "UNIQUE"
    varchar(150) jobTitle "nullable"
    date hireDate "nullable"
    boolean isActive DEFAULT true
    datetime dateCreation
    datetime dateModification
    datetime dateSuppression "nullable (soft delete)"
    uuid creerPar "nullable"
    uuid modifierPar "nullable"
    uuid supprimerPar "nullable"
  }
```

### Tables et colonnes

#### Table `users`
- `id` uuid, PK
- `email` varchar(255), UNIQUE, NOT NULL
- `motDePasse` varchar(255), NOT NULL (hashé bcrypt via hooks TypeORM)
- `role` enum('admin','user'), DEFAULT 'user'
- `dateCreation` datetime, auto
- `dateModification` datetime, auto
- `dateSuppression` datetime, nullable (soft delete)
- `creerPar` uuid, nullable
- `modifierPar` uuid, nullable
- `supprimerPar` uuid, nullable

Index:
- unique(email)

Contraintes/Comportements:
- Hook `@BeforeInsert/@BeforeUpdate` pour hasher `motDePasse` si non hashé.
- Soft delete activé via `DeleteDateColumn`.
- Seed admin: email `admin@demo.com`, mot de passe `admin123`, rôle `admin` créé si absent (idempotent).

#### Table `employees`
- `id` uuid, PK
- `firstName` varchar(150), NOT NULL
- `lastName` varchar(150), NOT NULL
- `email` varchar(255), UNIQUE, NOT NULL
- `jobTitle` varchar(150), nullable
- `hireDate` date, nullable
- `isActive` boolean, DEFAULT true
- `dateCreation` datetime, auto
- `dateModification` datetime, auto
- `dateSuppression` datetime, nullable (soft delete)
- `creerPar` uuid, nullable
- `modifierPar` uuid, nullable
- `supprimerPar` uuid, nullable

Index:
- unique(email)

---

## Seed admin
Implémenté dans `UsersService.onModuleInit()`:
- Recherche un utilisateur par email `admin@demo.com`.
- Si inexistant, création avec mot de passe `admin123` et rôle `admin`.
- Si existant, rien n’est créé.

---

## API (résumé)

### Auth
- `POST /auth/login`
  - Body: `{ email, password }`
  - Réponse: `{ accessToken, expiresIn }` (expiresIn en secondes, 1800)

### Users
- `GET /users`
- `GET /users/:id`
- `POST /users`
- `PATCH /users/:id`
- `DELETE /users/:id` (soft delete)

Champs attendus (création/mise à jour): `email`, `motDePasse`, `role` (enum admin|user).

### Employees
- `GET /employees`
- `GET /employees/:id`
- `POST /employees`
- `PATCH /employees/:id`
- `DELETE /employees/:id` (soft delete)

Champs attendus (création): `firstName`, `lastName`, `email`, `jobTitle?`, `hireDate? (YYYY-MM-DD)`, `isActive?`.

Audit: header optionnel `x-user-id` sur POST/PATCH/DELETE pour remplir `creerPar`/`modifierPar`/`supprimerPar`.

---

## Exemples d’utilisation

### 1) Se connecter
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@demo.com","password":"admin123"}'
```

### 2) Créer un employé (protégé)
```bash
ACCESS_TOKEN=... # token retourné par /auth/login
curl -X POST http://localhost:3000/employees \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "x-user-id: <uuid_admin>" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName":"Alice",
    "lastName":"Martin",
    "email":"alice.martin@example.com",
    "jobTitle":"Développeuse",
    "hireDate":"2025-01-10"
  }'
```

### 3) Suppression logique d’un employé
```bash
curl -X DELETE http://localhost:3000/employees/<id> \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "x-user-id: <uuid_admin>"
```

---

## Notes techniques
- TypeORM `synchronize: true` est activé en dev pour créer/mettre à jour les tables automatiquement. En production, utiliser des migrations.
- Les mots de passe sont hashés via bcrypt dans l’entité `User` (hooks TypeORM).
- Les suppressions sont logiques via `softDelete` (colonne `dateSuppression`).

