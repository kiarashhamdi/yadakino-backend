import { Controller, Get, Query } from '@nestjs/common';
import { CarsService } from './cars.service';

@Controller('cars')
export class CarsController {
  constructor(private readonly svc: CarsService) {}

  @Get('brands')
  getBrands() { return this.svc.getBrands(); }

  @Get('models')
  getModels(@Query('brandId') brandId?: string) { return this.svc.getModels(brandId); }

  @Get('provinces')
  getProvinces() { return this.svc.getProvinces(); }

  @Get('cities')
  getCities(@Query('provinceId') provinceId?: string) { return this.svc.getCities(provinceId); }
}
