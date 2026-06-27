import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStoreDto } from './dto/create-store.dto';

@Injectable()
export class StoresService {
  constructor(private readonly prisma: PrismaService) {}

  async create(ownerId: string, dto: CreateStoreDto) {
    const existing = await this.prisma.store.findUnique({ where: { ownerId } });
    if (existing) throw new ConflictException('شما قبلاً یک فروشگاه دارید');

    const slugTaken = await this.prisma.store.findUnique({ where: { slug: dto.slug } });
    if (slugTaken) throw new ConflictException('این نشانی (slug) قبلاً استفاده شده است');

    return this.prisma.store.create({ data: { ...dto, ownerId } });
  }

  findAll() {
    return this.prisma.store.findMany({
      where: { status: 'ACTIVE' },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, logoUrl: true, city: true },
    });
  }

  async findBySlug(slug: string) {
    const store = await this.prisma.store.findUnique({
      where: { slug },
      include: { products: { where: { status: 'ACTIVE' }, take: 20 } },
    });
    if (!store) throw new NotFoundException('فروشگاه یافت نشد');
    return store;
  }

  async getMyStore(ownerId: string) {
    const store = await this.prisma.store.findUnique({ where: { ownerId } });
    if (!store) throw new NotFoundException('شما هنوز فروشگاهی ندارید');
    return store;
  }
}
