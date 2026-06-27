import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CarsService {
  constructor(private readonly prisma: PrismaService) {}

  getBrands() {
    return this.prisma.carBrand.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, nameFa: true, logoUrl: true },
    });
  }

  getModels(brandId?: string) {
    return this.prisma.carModel.findMany({
      where:   brandId ? { brandId } : {},
      orderBy: { name: 'asc' },
      include: { brand: { select: { name: true, nameFa: true } } },
    });
  }

  getProvinces() {
    return this.prisma.province.findMany({
      orderBy: { nameFa: 'asc' },
      include: { cities: { orderBy: { nameFa: 'asc' } } },
    });
  }

  getCities(provinceId?: string) {
    return this.prisma.city.findMany({
      where:   provinceId ? { provinceId } : {},
      orderBy: { nameFa: 'asc' },
      include: { province: { select: { nameFa: true } } },
    });
  }
}
