import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  Entity,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import * as bcrypt from 'bcrypt';

export enum UserRole {
  ADMIN = 'admin',
  USER = 'user',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  motDePasse: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole;

  // Audit fields
  @CreateDateColumn({ name: 'dateCreation', type: 'datetime' })
  dateCreation: Date;

  @UpdateDateColumn({ name: 'dateModification', type: 'datetime' })
  dateModification: Date;

  // Soft delete date (assumption for "DateModification" mentioned)
  @DeleteDateColumn({ name: 'dateSuppression', type: 'datetime', nullable: true })
  dateSuppression?: Date | null;

  @Column({ name: 'creerPar', type: 'uuid', nullable: true })
  creerPar?: string | null;

  @Column({ name: 'modifierPar', type: 'uuid', nullable: true })
  modifierPar?: string | null;

  @Column({ name: 'supprimerPar', type: 'uuid', nullable: true })
  supprimerPar?: string | null;

  @BeforeInsert()
  async hashPasswordBeforeInsert(): Promise<void> {
    await this.hashPasswordIfNeeded();
  }

  @BeforeUpdate()
  async hashPasswordBeforeUpdate(): Promise<void> {
    await this.hashPasswordIfNeeded();
  }

  private async hashPasswordIfNeeded(): Promise<void> {
    if (!this.motDePasse) return;
    // Avoid double hashing if it already looks like a bcrypt hash
    const isAlreadyHashed = this.motDePasse.startsWith('$2a$') || this.motDePasse.startsWith('$2b$') || this.motDePasse.startsWith('$2y$');
    if (!isAlreadyHashed) {
      const saltRounds = 10;
      this.motDePasse = await bcrypt.hash(this.motDePasse, saltRounds);
    }
  }
}


