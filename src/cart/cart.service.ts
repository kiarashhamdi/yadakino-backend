import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const CART_INCLUDE = {
  items: {
    include: {
      product: {
        select: {
          id: true,
          nameFa: true,
          name: true,
          slug: true,
          price: true,
          imageUrls: true,
          inventory: {
            select: {
              quantity: true,
              reserved: true,
            },
          },
          store: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  },
} as const;

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  // Get or create cart
  async getCart(userId: string) {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
      include: CART_INCLUDE,
    });

    return this.addSummary(cart);
  }

  async addItem(userId: string, productId: string, quantity: number) {
    if (quantity < 1) {
      throw new BadRequestException('تعداد باید حداقل ۱ باشد');
    }

    const product = await this.prisma.product.findFirst({
      where: {
        id: productId,
        status: 'ACTIVE',
      },
      include: {
        inventory: true,
      },
    });

    if (!product) {
      throw new NotFoundException('محصول یافت نشد');
    }

    const available =
      (product.inventory?.quantity ?? 0) -
      (product.inventory?.reserved ?? 0);

    if (available < quantity) {
      throw new BadRequestException(`تنها ${available} عدد موجود است`);
    }

    const cart = await this.prisma.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    await this.prisma.cartItem.upsert({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
      create: {
        cartId: cart.id,
        productId,
        quantity,
      },
      update: {
        quantity,
      },
    });

    return this.getCart(userId);
  }

  async removeItem(userId: string, productId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      throw new NotFoundException('سبد خرید یافت نشد');
    }

    await this.prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
        productId,
      },
    });

    return this.getCart(userId);
  }

  async clear(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
    });

    if (cart) {
      await this.prisma.cartItem.deleteMany({
        where: {
          cartId: cart.id,
        },
      });
    }

    return { cleared: true };
  }

  private addSummary(cart: any) {
    // Ignore invalid cart items whose product was deleted
    const validItems = cart.items.filter(
      (item: any) => item.product !== null,
    );

    const itemCount = validItems.reduce(
      (sum: number, item: any) => sum + item.quantity,
      0,
    );

    const total = validItems.reduce(
      (sum: number, item: any) =>
        sum + Number(item.product.price) * item.quantity,
      0,
    );

    return {
      ...cart,
      items: validItems,
      itemCount,
      total: total.toFixed(2),
    };
  }
}