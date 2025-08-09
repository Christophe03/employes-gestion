import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum EmployeeGenre {
  MASCULIN = 'Masculin',
  FEMININ = 'Feminin',
}

@Entity('employees')
export class Employee {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  firstName: string;

  @Column({ type: 'varchar', length: 150 })
  lastName: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  jobTitle?: string | null;

  @Column({ type: 'date', nullable: true })
  hireDate?: string | null; // store as DATE (YYYY-MM-DD)

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'enum', enum: EmployeeGenre, nullable: true })
  genre?: EmployeeGenre | null;

  // Audit fields
  @CreateDateColumn({ name: 'dateCreation', type: 'datetime' })
  dateCreation: Date;

  @UpdateDateColumn({ name: 'dateModification', type: 'datetime' })
  dateModification: Date;

  @DeleteDateColumn({ name: 'dateSuppression', type: 'datetime', nullable: true })
  dateSuppression?: Date | null;

  @Column({ name: 'creerPar', type: 'uuid', nullable: true })
  creerPar?: string | null;

  @Column({ name: 'modifierPar', type: 'uuid', nullable: true })
  modifierPar?: string | null;

  @Column({ name: 'supprimerPar', type: 'uuid', nullable: true })
  supprimerPar?: string | null;
}


