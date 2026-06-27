import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserRole } from '../../generated/prisma/client.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Dashboard stats ──────────────────────────────────────────────
  async getStats() {
    const [
      totalUsers, totalOrders, totalProducts,
      totalMechanics, totalStores, totalBookings,
      pendingStores, pendingMechanics, pendingOrders,
      revenueResult,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.order.count(),
      this.prisma.catalogProduct.count({ where: { status: 'ACTIVE' } }),
      this.prisma.mechanic.count({ where: { status: 'ACTIVE' } }),
      this.prisma.store.count({ where: { status: 'ACTIVE' } }),
      this.prisma.mechanicBooking.count(),
      this.prisma.store.count({ where: { status: 'PENDING' } }),
      this.prisma.mechanic.count({ where: { status: 'PENDING' } }),
      this.prisma.order.count({ where: { status: 'PENDING' } }),
      this.prisma.order.aggregate({ _sum: { totalAmount: true }, where: { paymentStatus: 'PAID' } }),
    ]);

    const pendingCatalogProducts = await this.prisma.catalogProduct.count({ where: { status: 'DRAFT' } });

    return {
      totalUsers, totalOrders, totalProducts,
      totalMechanics, totalStores, totalBookings,
      pendingStores, pendingMechanics, pendingOrders,
      pendingCatalogProducts,
      totalRevenue: revenueResult._sum.totalAmount ?? 0,
    };
  }

  // ── User management ──────────────────────────────────────────────
  async getUsers(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;
    const where = search
      ? {
          OR: [
            { email:    { contains: search, mode: 'insensitive' as const } },
            { fullName: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where, skip, take: limit,
        select: { id: true, email: true, fullName: true, phone: true, role: true, isActive: true, isVerified: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { items, total, page, pages: Math.ceil(total / limit) };
  }

  async updateUserRole(userId: string, role: UserRole) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');
    return this.prisma.user.update({
      where: { id: userId },
      data:  { role },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
  }

  async toggleUserActive(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('کاربر یافت نشد');
    return this.prisma.user.update({
      where: { id: userId },
      data:  { isActive: !user.isActive },
      select: { id: true, email: true, fullName: true, role: true, isActive: true },
    });
  }

  // ── Store management ─────────────────────────────────────────────
  async getStores(status?: string) {
    return this.prisma.store.findMany({
      where:   status ? { status: status as never } : {},
      include: { owner: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStoreStatus(storeId: string, status: 'ACTIVE' | 'PENDING' | 'SUSPENDED') {
    const store = await this.prisma.store.findUnique({ where: { id: storeId } });
    if (!store) throw new NotFoundException('فروشگاه یافت نشد');
    return this.prisma.store.update({ where: { id: storeId }, data: { status } });
  }

  // ── Mechanic management ──────────────────────────────────────────
  async getMechanics(status?: string) {
    return this.prisma.mechanic.findMany({
      where:   status ? { status: status as never } : {},
      include: { user: { select: { fullName: true, email: true } }, services: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateMechanicStatus(mechanicId: string, status: 'ACTIVE' | 'PENDING' | 'SUSPENDED') {
    const m = await this.prisma.mechanic.findUnique({ where: { id: mechanicId } });
    if (!m) throw new NotFoundException('مکانیک یافت نشد');
    return this.prisma.mechanic.update({ where: { id: mechanicId }, data: { status } });
  }

  // ── Order management ─────────────────────────────────────────────
  async getOrders(status?: string, page = 1, limit = 20) {
    const skip  = (page - 1) * limit;
    const where = status ? { status: status as never } : {};

    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where, skip, take: limit,
        include: {
          user:  { select: { fullName: true, email: true } },
          items: { include: { product: { select: { nameFa: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
    ]);

    return { items, total, page, pages: Math.ceil(total / limit) };
  }

  async updateOrderStatus(
    orderId: string,
    status: string,
    paymentStatus?: string,
  ) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('سفارش یافت نشد');

    const validOrderStatuses = ['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','REFUNDED'];
    if (!validOrderStatuses.includes(status)) throw new BadRequestException('وضعیت نامعتبر');

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: status as never,
        ...(paymentStatus ? { paymentStatus: paymentStatus as never } : {}),
      },
      include: { user: { select: { fullName: true } }, items: true },
    });
  }

  // ── Category management ──────────────────────────────────────────
  async getCategories() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { children: true, _count: { select: { products: true } } },
      where:   { parentId: null },
    });
  }

  async createCategory(data: { name: string; nameFa: string; slug: string; parentId?: string; iconUrl?: string }) {
    const exists = await this.prisma.category.findUnique({ where: { slug: data.slug } });
    if (exists) throw new BadRequestException('این slug قبلاً استفاده شده است');
    return this.prisma.category.create({ data });
  }

  async updateCategory(id: string, data: { name?: string; nameFa?: string; iconUrl?: string }) {
    const cat = await this.prisma.category.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('دسته‌بندی یافت نشد');
    return this.prisma.category.update({ where: { id }, data });
  }

  async deleteCategory(id: string) {
    const cat = await this.prisma.category.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('دسته‌بندی یافت نشد');
    const productCount = await this.prisma.product.count({ where: { categoryId: id } });
    if (productCount > 0) throw new BadRequestException(`این دسته‌بندی ${productCount} محصول دارد و قابل حذف نیست`);
    await this.prisma.category.delete({ where: { id } });
    return { deleted: true };
  }
}
