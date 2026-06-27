import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCatalogProductDto } from './dto/create-catalog-product.dto';
import { Prisma } from '../../generated/prisma/client.js';

const CATALOG_INCLUDE = {
  category: { select: { nameFa: true, slug: true } },
  compatibility: {
    include: {
      model: { include: { brand: { select: { name: true, nameFa: true } } } },
    },
  },
  _count: { select: { listings: true } },
} as const;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Public: browse catalog ───────────────────────────────────────
  async search(query: {
    q?: string; category?: string; brand?: string;
    modelId?: string; page?: string; limit?: string;
  }) {
    const page  = Math.max(1, parseInt(query.page  ?? '1'));
    const limit = Math.min(50, parseInt(query.limit ?? '20'));
    const skip  = (page - 1) * limit;

    const where: Prisma.CatalogProductWhereInput = { status: 'ACTIVE' };

    if (query.q) {
      where.OR = [
        { name:      { contains: query.q, mode: 'insensitive' } },
        { nameFa:    { contains: query.q, mode: 'insensitive' } },
        { brand:     { contains: query.q, mode: 'insensitive' } },
        { oemNumber: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    if (query.category) where.category = { slug: query.category };
    if (query.brand)    where.brand     = { equals: query.brand, mode: 'insensitive' };
    if (query.modelId) {
      where.compatibility = { some: { modelId: query.modelId } };
    }

    const [items, total] = await Promise.all([
      this.prisma.catalogProduct.findMany({
        where, skip, take: limit,
        include: CATALOG_INCLUDE,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.catalogProduct.count({ where }),
    ]);

    return { items, total, page, pages: Math.ceil(total / limit) };
  }

  async getOne(slug: string) {
    const p = await this.prisma.catalogProduct.findUnique({
      where: { slug },
      include: {
        ...CATALOG_INCLUDE,
        listings: {
          where: { status: 'ACTIVE' },
          include: {
            store:     { select: { name: true, slug: true, city: true } },
            inventory: { select: { quantity: true, reserved: true } },
          },
          orderBy: { price: 'asc' },
        },
      },
    });
    if (!p) throw new NotFoundException('محصول یافت نشد');
    return p;
  }

  // ── Vendor / user: submit a new product to catalog ───────────────
  // Starts as DRAFT, admin approves it to ACTIVE
  async submit(userId: string, dto: CreateCatalogProductDto) {
    const slugTaken = await this.prisma.catalogProduct.findUnique({ where: { slug: dto.slug } });
    if (slugTaken) throw new BadRequestException('این slug قبلاً استفاده شده است');

    const { compatibility, ...data } = dto;
    return this.prisma.catalogProduct.create({
      data: {
        ...data,
        imageUrls: dto.imageUrls ?? [],
        submittedBy: userId,
        compatibility: compatibility
          ? { create: compatibility }
          : undefined,
      },
      include: CATALOG_INCLUDE,
    });
  }

  // ── Vendor: create a listing (price + stock) for an approved product ──
  async createListing(ownerId: string, catalogProductId: string, price: number, sku?: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new NotFoundException('فروشگاه یافت نشد');
    if (store.status !== 'ACTIVE') throw new ForbiddenException('فروشگاه شما هنوز تأیید نشده است');

    const product = await this.prisma.catalogProduct.findUnique({ where: { id: catalogProductId } });
    if (!product || product.status !== 'ACTIVE') {
      throw new NotFoundException('محصول در کاتالوگ یافت نشد یا تأیید نشده است');
    }

    const existing = await this.prisma.storeProduct.findUnique({
      where: { storeId_catalogProductId: { storeId: store.id, catalogProductId } },
    });
    if (existing) throw new BadRequestException('شما قبلاً این محصول را لیست کرده‌اید');

    return this.prisma.storeProduct.create({
      data: {
        storeId: store.id,
        catalogProductId,
        price,
        sku,
        inventory: { create: { quantity: 0, reserved: 0 } },
      },
      include: {
        catalogProduct: { select: { nameFa: true, slug: true } },
        inventory: true,
      },
    });
  }

  // ── Vendor: get my listings ──────────────────────────────────────
  async getMyListings(ownerId: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new NotFoundException('فروشگاه یافت نشد');

    return this.prisma.storeProduct.findMany({
      where: { storeId: store.id },
      include: {
        catalogProduct: { select: { nameFa: true, name: true, slug: true, brand: true, oemNumber: true, imageUrls: true } },
        inventory: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateListingStock(ownerId: string, listingId: string, quantity: number) {
    const listing = await this.assertOwnsListing(ownerId, listingId);
    return this.prisma.storeInventory.upsert({
      where:  { storeProductId: listing.id },
      update: { quantity },
      create: { storeProductId: listing.id, quantity, reserved: 0 },
    });
  }

  async updateListingPrice(ownerId: string, listingId: string, price: number) {
    const listing = await this.assertOwnsListing(ownerId, listingId);
    return this.prisma.storeProduct.update({
      where: { id: listing.id },
      data:  { price },
    });
  }

  async publishListing(ownerId: string, listingId: string) {
    const listing = await this.assertOwnsListing(ownerId, listingId);
    const inv = await this.prisma.storeInventory.findUnique({ where: { storeProductId: listing.id } });
    if (!inv || inv.quantity === 0) {
      throw new BadRequestException('ابتدا موجودی محصول را وارد کنید');
    }
    return this.prisma.storeProduct.update({
      where: { id: listing.id },
      data:  { status: 'ACTIVE' },
    });
  }

  async deleteListing(ownerId: string, listingId: string) {
    const listing = await this.assertOwnsListing(ownerId, listingId);
    await this.prisma.storeProduct.update({ where: { id: listing.id }, data: { status: 'ARCHIVED' } });
    return { archived: true };
  }

  // ── Admin: approve catalog product ───────────────────────────────
  async approveCatalogProduct(productId: string) {
    return this.prisma.catalogProduct.update({
      where: { id: productId },
      data:  { status: 'ACTIVE' },
    });
  }

  async getPendingCatalogProducts() {
    return this.prisma.catalogProduct.findMany({
      where:   { status: 'DRAFT' },
      include: CATALOG_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });
  }

  private async assertOwnsListing(ownerId: string, listingId: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new NotFoundException('فروشگاه یافت نشد');
    const listing = await this.prisma.storeProduct.findFirst({ where: { id: listingId, storeId: store.id } });
    if (!listing) throw new NotFoundException('لیستینگ یافت نشد');
    return listing;
  }
}
