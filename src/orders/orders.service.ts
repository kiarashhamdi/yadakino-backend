import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Prisma } from '../../generated/prisma/client.js';

const ORDER_INCLUDE = {
  items: {
    include: {
      product: {
        select: { id: true, nameFa: true, name: true, slug: true, imageUrls: true },
      },
    },
  },
} as const;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Customer: place order from cart ──────────────────────────────
  async createFromCart(userId: string, dto: CreateOrderDto) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: { inventory: true },
            },
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('سبد خرید شما خالی است');
    }

    // Validate stock for every item
    for (const item of cart.items) {
      const available =
        (item.product?.inventory?.quantity ?? 0) -
        (item.product?.inventory?.reserved ?? 0);
      if (available < item.quantity) {
        throw new BadRequestException(
          `موجودی کافی برای "${item.product?.nameFa}" وجود ندارد (${available} عدد موجود)`,
        );
      }
    }

    const totalAmount = cart.items.reduce((sum, item) => {
      if (!item.product) return sum;

      return sum + Number(item.product.price) * item.quantity;
    }, 0);

    // Create order + items + reserve inventory — all in one transaction
    const order = await this.prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          userId,
          totalAmount: new Prisma.Decimal(totalAmount.toFixed(2)),
          shippingName:    dto.shippingName,
          shippingPhone:   dto.shippingPhone,
          shippingAddress: dto.shippingAddress,
          shippingCity:    dto.shippingCity,
          shippingCountry: dto.shippingCountry,
          notes: dto.notes,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity:  item.quantity,
              unitPrice: item.product?.price || 0,
              storeId:   item.product?.storeId || "1",
            })),
          },
        },
        include: ORDER_INCLUDE,
      });

      // Reserve inventory for each item
      for (const item of cart.items) {
        await tx.inventory.update({
          where: { productId: item.productId || undefined },
          data:  { reserved: { increment: item.quantity } },
        });
      }

      // Clear the cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return newOrder;
    });

    return order;
  }

  // ── Customer: list own orders ────────────────────────────────────
  findAllForUser(userId: string) {
    return this.prisma.order.findMany({
      where:   { userId },
      include: ORDER_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Customer: get one order ──────────────────────────────────────
  async findOne(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where:   { id: orderId },
      include: ORDER_INCLUDE,
    });
    if (!order) throw new NotFoundException('سفارش یافت نشد');
    if (order.userId !== userId) throw new ForbiddenException();
    return order;
  }

  // ── Customer: cancel a PENDING order ────────────────────────────
  async cancel(userId: string, orderId: string) {
    const order = await this.findOne(userId, orderId);

    if (order.status !== 'PENDING') {
      throw new BadRequestException('فقط سفارش‌های در انتظار را می‌توان لغو کرد');
    }

    return this.prisma.$transaction(async (tx) => {
      // Release reserved inventory
      for (const item of order.items) {
        await tx.inventory.update({
          where: { productId: item.productId || undefined },
          data:  { reserved: { decrement: item.quantity } },
        });
      }

      return tx.order.update({
        where: { id: orderId },
        data:  { status: 'CANCELLED' },
        include: ORDER_INCLUDE,
      });
    });
  }

  // ── Vendor: orders that include their products ───────────────────
  async findForVendor(ownerId: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new NotFoundException('فروشگاه یافت نشد');

    const orderItems = await this.prisma.orderItem.findMany({
      where: { storeId: store.id },
      include: {
        order: true,
        product: { select: { id: true, nameFa: true, imageUrls: true } },
      },
      orderBy: { order: { createdAt: 'desc' } },
    });

    return orderItems;
  }

  // ── Vendor: update status of their order items ───────────────────
  async updateOrderStatus(ownerId: string, orderId: string, status: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new ForbiddenException();

    // Verify this order has items from this store
    const hasItems = await this.prisma.orderItem.count({
      where: { orderId, storeId: store.id },
    });
    if (!hasItems) throw new ForbiddenException('دسترسی مجاز نیست');

    const validStatuses = ['CONFIRMED', 'PROCESSING', 'SHIPPED'];
    if (!validStatuses.includes(status)) {
      throw new BadRequestException('وضعیت نامعتبر است');
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data:  { status: status as never },
      include: ORDER_INCLUDE,
    });
  }
}
