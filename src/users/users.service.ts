import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';

import { UpdateUserDto } from './dto/update-user.dto';
import { CreateUserDto } from './dto/create-user.dto';


@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureDefaultAdmin();
  }

  async ensureDefaultAdmin(): Promise<void> {
    const email = 'admin@demo.com';
    const plainPassword = 'admin123';

    const existing = await this.userRepository.findOne({ where: { email } });
    if (existing) {
      this.logger.log('Default admin user already exists. Skipping seed.');
      return;
    }

    const user = this.userRepository.create({ email, motDePasse: plainPassword, role: UserRole.ADMIN });
    await this.userRepository.save(user);
    this.logger.log('Default admin user created.');
  }

  async create(createDto: CreateUserDto, actorUserId?: string): Promise<User> {
    const entity = this.userRepository.create({
      ...createDto,
      creerPar: actorUserId ?? null,
    });
    return this.userRepository.save(entity);
  }

  async findAll(): Promise<User[]> {
    return this.userRepository.find();
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with id ${id} not found`);
    }
    return user;
  }

  async update(id: string, updateDto: UpdateUserDto, actorUserId?: string): Promise<User> {
    const user = await this.findOne(id);
    Object.assign(user, updateDto, { modifierPar: actorUserId ?? user.modifierPar ?? null });
    return this.userRepository.save(user);
  }

  async remove(id: string, actorUserId?: string): Promise<void> {
    await this.userRepository.update({ id }, { supprimerPar: actorUserId ?? null });
    await this.userRepository.softDelete(id);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }
}
