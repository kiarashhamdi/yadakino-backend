import { Controller, Get, Param } from '@nestjs/common';
import { CategoriesService } from './categories.service';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly svc: CategoriesService) {}

  @Get()
  findAll() { return this.svc.findAll(); }

  @Get(':slug')
  findOne(@Param('slug') slug: string) { return this.svc.findOne(slug); }
}
