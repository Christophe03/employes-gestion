import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Employee } from './entities/employee.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
  ) {}

  async create(createDto: CreateEmployeeDto, actorUserId?: string): Promise<Employee> {
    const employee = this.employeeRepository.create({
      ...createDto,
      creerPar: actorUserId ?? null,
      isActive: createDto.isActive ?? true,
    });
    return this.employeeRepository.save(employee);
  }

  async findAll(): Promise<Employee[]> {
    return this.employeeRepository.find();
  }

  async findOne(id: string): Promise<Employee> {
    const employee = await this.employeeRepository.findOne({ where: { id } });
    if (!employee) {
      throw new NotFoundException(`Employee with id ${id} not found`);
    }
    return employee;
  }

  async update(id: string, updateDto: UpdateEmployeeDto, actorUserId?: string): Promise<Employee> {
    const employee = await this.findOne(id);
    Object.assign(employee, updateDto, { modifierPar: actorUserId ?? employee.modifierPar ?? null });
    return this.employeeRepository.save(employee);
  }

  async remove(id: string, actorUserId?: string): Promise<void> {
    // Set audit field then soft delete
    await this.employeeRepository.update({ id }, { supprimerPar: actorUserId ?? null });
    await this.employeeRepository.softDelete(id);
  }
}
