import { Body, Controller, Delete, Get, Headers, Param, Patch, Post } from '@nestjs/common';
import { ParseUUIDPipe } from '@nestjs/common';
import { EmployeesService } from './employees.service';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Post()
  create(
    @Body() createDto: CreateEmployeeDto,
    @Headers('x-user-id') actorUserId?: string,
  ) {
    return this.employeesService.create(createDto, actorUserId);
  }

  @Get()
  findAll() {
    return this.employeesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.employeesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updateDto: UpdateEmployeeDto,
    @Headers('x-user-id') actorUserId?: string,
  ) {
    return this.employeesService.update(id, updateDto, actorUserId);
  }

  @Delete(':id')
  remove(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Headers('x-user-id') actorUserId?: string,
  ) {
    return this.employeesService.remove(id, actorUserId);
  }
}
