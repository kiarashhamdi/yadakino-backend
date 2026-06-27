import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductsQueryDto } from './dto/products-query.dto';
import { Prisma } from '../../generated/prisma/client.js';

const PRODUCT_SELECT = {
  id: true, nameFa: true, name: true, slug: true, price: true,
  brand: true, oemNumber: true, imageUrls: true, warranty: true, status: true,
  category: { select: { nameFa: true, slug: true } },
  store: { select: { name: true, slug: true, city: true } },
  inventory: { select: { quantity: true, reserved: true } },
} as const;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Public listing with full filter stack ────────────────────────
  async findAll(query: ProductsQueryDto) {
    const page  = Math.max(1, parseInt(query.page  ?? '1'));
    const limit = Math.min(50, parseInt(query.limit ?? '20'));
    const skip  = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = { status: 'ACTIVE' };

    // Text search across name, nameFa, brand, oemNumber
    if (query.q) {
      where.OR = [
        { name:      { contains: query.q, mode: 'insensitive' } },
        { nameFa:    { contains: query.q, mode: 'insensitive' } },
        { brand:     { contains: query.q, mode: 'insensitive' } },
        { oemNumber: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    if (query.category) {
      where.category = { slug: query.category };
    }
    if (query.brand)   where.brand   = { equals: query.brand, mode: 'insensitive' };
    if (query.storeId) where.storeId = query.storeId;

    if (query.minPrice || query.maxPrice) {
      where.price = {};
      if (query.minPrice) where.price.gte = parseFloat(query.minPrice);
      if (query.maxPrice) where.price.lte = parseFloat(query.maxPrice);
    }

    // ── Vehicle compatibility filter (Module 2) ───────────────────
    if (query.vehicleBrand && query.vehicleModel && query.vehicleYear) {
      const year = parseInt(query.vehicleYear);
      where.compatibility = {
        some: {
          brand:    { equals: query.vehicleBrand, mode: 'insensitive' },
          model:    { equals: query.vehicleModel, mode: 'insensitive' },
          yearFrom: { lte: year },
          yearTo:   { gte: year },
          ...(query.vehicleFuel         ? { OR: [{ fuelType: null }, { fuelType: query.vehicleFuel }] }         : {}),
          ...(query.vehicleTransmission ? { OR: [{ transmission: null }, { transmission: query.vehicleTransmission }] } : {}),
        },
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({ where, skip, take: limit, select: PRODUCT_SELECT, orderBy: { createdAt: 'desc' } }),
      this.prisma.product.count({ where }),
    ]);

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async findOne(slug: string) {
    const p = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        store: { select: { name: true, slug: true, city: true, phone: true } },
        inventory: true,
        compatibility: true,
      },
    });
    if (!p) throw new NotFoundException('محصول یافت نشد');
    return p;
  }

  // ── Vendor: create a product for their own store ─────────────────
  async create(ownerId: string, dto: CreateProductDto) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new ForbiddenException('ابتدا باید یک فروشگاه ایجاد کنید');
    if (store.status !== 'ACTIVE') throw new ForbiddenException('فروشگاه شما هنوز تأیید نشده است');

    const { compatibility, ...productData } = dto;

    return this.prisma.product.create({
      data: {
        ...productData,
        storeId: store.id,
        imageUrls: dto.imageUrls ?? [],
        compatibility: compatibility
          ? { create: compatibility }
          : undefined,
        inventory: {
          create: { quantity: 0, reserved: 0 },
        },
      },
      include: { compatibility: true, inventory: true },
    });
  }

  // ── Vendor: update stock ─────────────────────────────────────────
  async updateStock(ownerId: string, productId: string, quantity: number) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new ForbiddenException('فروشگاه یافت نشد');

    const product = await this.prisma.product.findFirst({
      where: { id: productId, storeId: store.id },
    });
    if (!product) throw new NotFoundException('محصول یافت نشد');

    return this.prisma.inventory.upsert({
      where:  { productId },
      update: { quantity },
      create: { productId, quantity, reserved: 0 },
    });
  }

  // ── Vendor: publish a draft ──────────────────────────────────────
  async publish(ownerId: string, productId: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new ForbiddenException('فروشگاه یافت نشد');
    const product = await this.prisma.product.findFirst({ where: { id: productId, storeId: store.id } });
    if (!product) throw new NotFoundException('محصول یافت نشد');
    return this.prisma.product.update({ where: { id: productId }, data: { status: 'ACTIVE' } });
  }
}
