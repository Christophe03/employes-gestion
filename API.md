## API – Employés Gestion (NestJS Backend)

Base URL (dev): `http://localhost:3000`

- Auth: JWT Bearer. Tous les endpoints (sauf `/auth/login`) nécessitent l'en-tête `Authorization: Bearer <token>`.
- Audit: en-tête optionnel `x-user-id: <uuid>` sur POST/PATCH/DELETE pour remplir `creerPar`/`modifierPar`/`supprimerPar`.

---

## Authentification

### POST /auth/login
- Description: Authentifie un utilisateur et retourne un JWT (expire en 30 minutes).
- Body
```json
{
  "email": "admin@demo.com",
  "password": "admin123"
}
```
- 200 OK
```json
{
  "accessToken": "<JWT>",
  "expiresIn": 1800
}
```
- 401 Unauthorized si identifiants invalides

Intégration Angular (extrait):
```ts
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = 'http://localhost:3000/auth';
  constructor(private http: HttpClient) {}

  login(email: string, password: string) {
    return this.http.post<{ accessToken: string; expiresIn: number }>(`${this.api}/login`, { email, password }).pipe(
      tap(res => {
        localStorage.setItem('accessToken', res.accessToken);
        localStorage.setItem('expiresAt', String(Date.now() + res.expiresIn * 1000));
      })
    );
  }
}

@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler) {
    const token = localStorage.getItem('accessToken');
    const exp = Number(localStorage.getItem('expiresAt'));
    if (!token || !exp || Date.now() >= exp) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('expiresAt');
      return next.handle(req);
    }
    return next.handle(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
  }
}
```

---

## Users
Ressource: `users`

### GET /users
- Description: Liste tous les utilisateurs.
- 200 OK: `User[]`

Exemple Angular:
```ts
getUsers() { return this.http.get<User[]>(`http://localhost:3000/users`); }
```

### GET /users/:id
- Description: Récupère un utilisateur par id (UUID).
- 200 OK: `User`
- 404 si introuvable

```ts
getUser(id: string) { return this.http.get<User>(`http://localhost:3000/users/${id}`); }
```

### POST /users
- Description: Crée un utilisateur.
- Headers optionnels: `x-user-id`
- Body
```json
{ "email": "john@doe.com", "motDePasse": "secret123", "role": "user" }
```
- 201 Created: `User`

```ts
createUser(dto: { email: string; motDePasse: string; role?: 'admin'|'user' }, actorId?: string) {
  const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
  return this.http.post<User>(`http://localhost:3000/users`, dto, { headers });
}
```

### PATCH /users/:id
- Description: Met à jour un utilisateur (partiel).
- Headers optionnels: `x-user-id`
- Body
```json
{ "email": "john.new@doe.com", "motDePasse": "newpass", "role": "admin" }
```
- 200 OK: `User`
- 404 si introuvable

```ts
updateUser(id: string, dto: Partial<{ email: string; motDePasse: string; role: 'admin'|'user' }>, actorId?: string) {
  const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
  return this.http.patch<User>(`http://localhost:3000/users/${id}`, dto, { headers });
}
```

### DELETE /users/:id
- Description: Suppression logique (soft delete).
- Headers optionnels: `x-user-id`
- 200 OK (vide)
- 404 si introuvable

```ts
deleteUser(id: string, actorId?: string) {
  const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
  return this.http.delete<void>(`http://localhost:3000/users/${id}`, { headers });
}
```

---

## Employees
Ressource: `employees`

### GET /employees
- Description: Liste tous les employés.
- 200 OK: `Employee[]`

```ts
getEmployees() { return this.http.get<Employee[]>(`http://localhost:3000/employees`); }
```

### GET /employees/:id
- Description: Récupère un employé par id (UUID).
- 200 OK: `Employee`
- 404 si introuvable

```ts
getEmployee(id: string) { return this.http.get<Employee>(`http://localhost:3000/employees/${id}`); }
```

### POST /employees
- Description: Crée un employé.
- Headers optionnels: `x-user-id`
- Body
```json
{
  "firstName": "Alice",
  "lastName": "Martin",
  "email": "alice.martin@example.com",
  "jobTitle": "Développeuse",
  "hireDate": "2025-01-10",
  "isActive": true
}
```
- 201 Created: `Employee`

```ts
createEmployee(dto: CreateEmployeeDto, actorId?: string) {
  const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
  return this.http.post<Employee>(`http://localhost:3000/employees`, dto, { headers });
}
```

### PATCH /employees/:id
- Description: Met à jour un employé (partiel).
- Headers optionnels: `x-user-id`
- 200 OK: `Employee`
- 404 si introuvable

```ts
updateEmployee(id: string, dto: Partial<CreateEmployeeDto>, actorId?: string) {
  const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
  return this.http.patch<Employee>(`http://localhost:3000/employees/${id}`, dto, { headers });
}
```

### DELETE /employees/:id
- Description: Suppression logique (soft delete).
- Headers optionnels: `x-user-id`
- 200 OK (vide)
- 404 si introuvable

```ts
deleteEmployee(id: string, actorId?: string) {
  const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
  return this.http.delete<void>(`http://localhost:3000/employees/${id}`, { headers });
}
```

---

## Notes d’intégration Angular
- Importer `HttpClientModule` dans `AppModule`.
- Fournir `JwtInterceptor` via `HTTP_INTERCEPTORS` (multi).
- Guard de route basé sur un service `AuthService.isLoggedIn()` et redirection `/login` si token expiré.
- À l’expiration (30 min), le backend répond 401: intercepteur global doit nettoyer le storage et rediriger.

---

## Types côté Front (exemple)
```ts
export type Role = 'admin' | 'user';

export interface User {
  id: string;
  email: string;
  role: Role;
  dateCreation: string;
  dateModification: string;
  dateSuppression?: string | null;
  creerPar?: string | null;
  modifierPar?: string | null;
  supprimerPar?: string | null;
}

export interface CreateEmployeeDto {
  firstName: string;
  lastName: string;
  email: string;
  jobTitle?: string;
  hireDate?: string; // YYYY-MM-DD
  isActive?: boolean;
}

export interface Employee extends CreateEmployeeDto {
  id: string;
  dateCreation: string;
  dateModification: string;
  dateSuppression?: string | null;
  creerPar?: string | null;
  modifierPar?: string | null;
  supprimerPar?: string | null;
}
```

---

## Récapitulatif endpoints
- Auth: `POST /auth/login`
- Users: `GET /users`, `GET /users/:id`, `POST /users`, `PATCH /users/:id`, `DELETE /users/:id`
- Employees: `GET /employees`, `GET /employees/:id`, `POST /employees`, `PATCH /employees/:id`, `DELETE /employees/:id`

Toutes les méthodes (sauf login) nécessitent `Authorization: Bearer <token>`. Utiliser `x-user-id` pour l’audit.
