import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStoreDto } from '../stores/dto/create-store.dto';
import { CreateProductDto } from '../products/dto/create-product.dto';

@Injectable()
export class VendorService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Store registration ───────────────────────────────────────────
  async registerStore(ownerId: string, dto: CreateStoreDto) {
    const existing = await this.prisma.store.findUnique({ where: { ownerId } });
    if (existing) throw new ConflictException('شما قبلاً یک فروشگاه دارید');

    const slugTaken = await this.prisma.store.findUnique({ where: { slug: dto.slug } });
    if (slugTaken) throw new ConflictException('این نشانی (slug) قبلاً استفاده شده');

    return this.prisma.store.create({ data: { ...dto, ownerId } });
  }

  async getMyStore(ownerId: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new NotFoundException('فروشگاهی ثبت نشده است');
    return store;
  }

  // ── Product management ───────────────────────────────────────────
  async getMyProducts(ownerId: string) {
    const store = await this.getMyStore(ownerId);
    return this.prisma.product.findMany({
      where:   { storeId: store.id },
      include: { inventory: true, category: { select: { nameFa: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createProduct(ownerId: string, dto: CreateProductDto) {
    const store = await this.getMyStore(ownerId);
    if (store.status !== 'ACTIVE') {
      throw new ForbiddenException('فروشگاه شما هنوز تأیید نشده است. با پشتیبانی تماس بگیرید.');
    }

    const { compatibility, ...productData } = dto;
    return this.prisma.product.create({
      data: {
        ...productData,
        storeId:   store.id,
        imageUrls: dto.imageUrls ?? [],
        compatibility: compatibility ? { create: compatibility } : undefined,
        inventory: { create: { quantity: 0, reserved: 0 } },
      },
      include: { compatibility: true, inventory: true },
    });
  }

  async updateProduct(ownerId: string, productId: string, dto: Partial<CreateProductDto>) {
    await this.assertOwnsProduct(ownerId, productId);
    const { compatibility, ...rest } = dto;
    return this.prisma.product.update({
      where: { id: productId },
      data:  rest,
      include: { inventory: true },
    });
  }

  async deleteProduct(ownerId: string, productId: string) {
    await this.assertOwnsProduct(ownerId, productId);
    await this.prisma.product.update({
      where: { id: productId },
      data:  { status: 'ARCHIVED' },
    });
    return { id: productId, archived: true };
  }

  async updateStock(ownerId: string, productId: string, quantity: number) {
    await this.assertOwnsProduct(ownerId, productId);
    return this.prisma.inventory.update({
      where: { productId },
      data:  { quantity },
    });
  }

  async publishProduct(ownerId: string, productId: string) {
    await this.assertOwnsProduct(ownerId, productId);
    return this.prisma.product.update({
      where: { id: productId },
      data:  { status: 'ACTIVE' },
      include: { inventory: true },
    });
  }

  // ── Incoming orders ──────────────────────────────────────────────
  async getIncomingOrders(ownerId: string) {
    const store = await this.getMyStore(ownerId);
    return this.prisma.orderItem.findMany({
      where: { storeId: store.id },
      include: {
        order: {
          select: {
            id: true, status: true, paymentStatus: true, createdAt: true,
            shippingName: true, shippingPhone: true, shippingCity: true,
          },
        },
        product: { select: { id: true, nameFa: true, imageUrls: true, price: true } },
      },
      orderBy: { order: { createdAt: 'desc' } },
    });
  }

  // ── Helper ───────────────────────────────────────────────────────
  private async assertOwnsProduct(ownerId: string, productId: string) {
    const store = await this.getMyStore(ownerId);
    const product = await this.prisma.product.findFirst({
      where: { id: productId, storeId: store.id },
    });
    if (!product) throw new NotFoundException('محصول یافت نشد');
    return product;
  }
}
