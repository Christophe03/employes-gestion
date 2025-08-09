## Guide Frontend (Angular) – Intégration avec le backend Employés Gestion

Ce document explique comment intégrer un frontend Angular avec le backend NestJS: authentification JWT (30 min), interceptors/guards, et CRUD pour Users et Employees.

### Prérequis
- Angular 16+
- Node.js 18+

### 1) Création du projet et dépendances
```bash
npm install -g @angular/cli
ng new employes-gestion-front --routing --style=scss
cd employes-gestion-front
npm install
```

### 2) Configuration de l’API (environnements)
`src/environments/environment.ts`
```ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:3000',
};
```
`src/environments/environment.prod.ts`
```ts
export const environment = {
  production: true,
  apiBaseUrl: 'https://backend.prod', // à ajuster
};
```

### 3) Types partagés (alignés sur le backend)
`src/app/core/models/types.ts`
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

export interface CreateUserDto {
  email: string;
  motDePasse: string;
  role?: Role;
}

export interface UpdateUserDto {
  email?: string;
  motDePasse?: string;
  role?: Role;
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

### 4) Module Core (HttpClient, Interceptor, Guard)
`app.module.ts`
```ts
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { JwtInterceptor } from './core/security/jwt.interceptor';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AppRoutingModule, HttpClientModule],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

`src/app/core/security/auth.service.ts`
```ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = `${environment.apiBaseUrl}/auth`;

  constructor(private http: HttpClient) {}

  login(email: string, password: string) {
    return this.http
      .post<{ accessToken: string; expiresIn: number }>(`${this.api}/login`, {
        email,
        password,
      })
      .pipe(
        tap((res) => {
          const expiresAt = Date.now() + res.expiresIn * 1000;
          localStorage.setItem('accessToken', res.accessToken);
          localStorage.setItem('expiresAt', String(expiresAt));
        }),
      );
  }

  logout() {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('expiresAt');
  }

  isLoggedIn(): boolean {
    const token = localStorage.getItem('accessToken');
    const exp = Number(localStorage.getItem('expiresAt'));
    return !!token && !!exp && Date.now() < exp;
  }
}
```

`src/app/core/security/jwt.interceptor.ts`
```ts
import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable()
export class JwtInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem('accessToken');
    const exp = Number(localStorage.getItem('expiresAt'));

    if (!token || !exp || Date.now() >= exp) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('expiresAt');
      return next.handle(req);
    }

    const authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
    return next.handle(authReq);
  }
}
```

`src/app/core/security/auth.guard.ts`
```ts
import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}
  canActivate(): boolean {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return false;
    }
    return true;
  }
}
```

### 5) Services d’accès API (Users / Employees)
`src/app/core/services/users.service.ts`
```ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { User, CreateUserDto, UpdateUserDto } from '../models/types';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly api = `${environment.apiBaseUrl}/users`;
  constructor(private http: HttpClient) {}

  findAll() { return this.http.get<User[]>(this.api); }
  findOne(id: string) { return this.http.get<User>(`${this.api}/${id}`); }
  create(dto: CreateUserDto, actorId?: string) {
    const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
    return this.http.post<User>(this.api, dto, { headers });
  }
  update(id: string, dto: UpdateUserDto, actorId?: string) {
    const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
    return this.http.patch<User>(`${this.api}/${id}`, dto, { headers });
  }
  remove(id: string, actorId?: string) {
    const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
    return this.http.delete<void>(`${this.api}/${id}`, { headers });
  }
}
```

`src/app/core/services/employees.service.ts`
```ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Employee, CreateEmployeeDto } from '../models/types';

@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private readonly api = `${environment.apiBaseUrl}/employees`;
  constructor(private http: HttpClient) {}

  findAll() { return this.http.get<Employee[]>(this.api); }
  findOne(id: string) { return this.http.get<Employee>(`${this.api}/${id}`); }
  create(dto: CreateEmployeeDto, actorId?: string) {
    const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
    return this.http.post<Employee>(this.api, dto, { headers });
  }
  update(id: string, dto: Partial<CreateEmployeeDto>, actorId?: string) {
    const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
    return this.http.patch<Employee>(`${this.api}/${id}`, dto, { headers });
  }
  remove(id: string, actorId?: string) {
    const headers = actorId ? new HttpHeaders({ 'x-user-id': actorId }) : undefined;
    return this.http.delete<void>(`${this.api}/${id}`, { headers });
  }
}
```

### 6) Routing protégé et écrans
`src/app/app-routing.module.ts`
```ts
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/security/auth.guard';
import { LoginComponent } from './features/auth/login.component';
import { EmployeesPageComponent } from './features/employees/employees-page.component';
import { UsersPageComponent } from './features/users/users-page.component';

const routes: Routes = [
  { path: 'login', component: LoginComponent },
  { path: 'employees', component: EmployeesPageComponent, canActivate: [AuthGuard] },
  { path: 'users', component: UsersPageComponent, canActivate: [AuthGuard] },
  { path: '', redirectTo: 'employees', pathMatch: 'full' },
  { path: '**', redirectTo: 'employees' },
];

@NgModule({ imports: [RouterModule.forRoot(routes)], exports: [RouterModule] })
export class AppRoutingModule {}
```

`src/app/features/auth/login.component.ts`
```ts
import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/security/auth.service';

@Component({ selector: 'app-login', template: `
<form [formGroup]="form" (ngSubmit)="onSubmit()">
  <input placeholder="Email" formControlName="email" type="email" />
  <input placeholder="Mot de passe" formControlName="password" type="password" />
  <button type="submit" [disabled]="form.invalid">Se connecter</button>
</form>
` })
export class LoginComponent {
  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });
  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}
  onSubmit() {
    if (this.form.invalid) return;
    const { email, password } = this.form.value as any;
    this.auth.login(email, password).subscribe(() => this.router.navigate(['/employees']));
  }
}
```

`src/app/features/employees/employees-page.component.ts`
```ts
import { Component, OnInit } from '@angular/core';
import { EmployeesService } from '../../core/services/employees.service';
import { Employee } from '../../core/models/types';

@Component({ selector: 'app-employees', template: `
<div>
  <h2>Employees</h2>
  <ul>
    <li *ngFor="let e of employees">{{ e.firstName }} {{ e.lastName }} ({{ e.email }})</li>
  </ul>
</div>
` })
export class EmployeesPageComponent implements OnInit {
  employees: Employee[] = [];
  constructor(private employeesService: EmployeesService) {}
  ngOnInit() {
    this.employeesService.findAll().subscribe((list) => (this.employees = list));
  }
}
```

`src/app/features/users/users-page.component.ts`
```ts
import { Component, OnInit } from '@angular/core';
import { UsersService } from '../../core/services/users.service';
import { User } from '../../core/models/types';

@Component({ selector: 'app-users', template: `
<div>
  <h2>Users</h2>
  <ul>
    <li *ngFor="let u of users">{{ u.email }} ({{ u.role }})</li>
  </ul>
</div>
` })
export class UsersPageComponent implements OnInit {
  users: User[] = [];
  constructor(private usersService: UsersService) {}
  ngOnInit() {
    this.usersService.findAll().subscribe((list) => (this.users = list));
  }
}
```

### 7) Flux de bout en bout
- Login: `AuthService.login()` → stockage token + `expiresAt` → `JwtInterceptor` ajoute `Authorization`.
- Listing: `EmployeesService.findAll()` / `UsersService.findAll()`.
- Création: `create()` avec header `x-user-id`.
- Mise à jour: `update()` idem.
- Suppression: `remove()` (soft delete) idem.
- Expiration: après 30 minutes, 401; l’intercepteur nettoie le storage et le guard redirige `/login`.

### 8) Commandes utiles
```bash
ng serve -o
ng g c features/auth/login --skip-tests
ng g c features/employees/employees-page --skip-tests
ng g c features/users/users-page --skip-tests
ng g s core/services/users --skip-tests
ng g s core/services/employees --skip-tests
```

### 9) Bonnes pratiques
- Centraliser `apiBaseUrl` via `environment`.
- Gérer globalement 401 dans l’intercepteur.
- Valider avec Reactive Forms.
- Ne jamais stocker le mot de passe; seulement le token (ou mieux: mémoire + refresh si implémenté).
