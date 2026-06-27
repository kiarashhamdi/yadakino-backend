import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterMechanicDto } from './dto/register-mechanic.dto';
import { MechanicsQueryDto } from './dto/mechanics-query.dto';
import { AddServiceDto } from './dto/add-service.dto';
import { Prisma } from '../../generated/prisma/client.js';

const MECHANIC_PUBLIC_SELECT = {
  id: true, shopName: true, bio: true, phone: true, city: true,
  latitude: true, longitude: true, serviceRadius: true, status: true,
  yearsExperience: true, avatarUrl: true, offersMobile: true,
  offersEmergency: true, supportedBrands: true,
  services: true,
  user: { select: { fullName: true } },
} as const;

@Injectable()
export class MechanicsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Register as mechanic ─────────────────────────────────────────
  async register(userId: string, dto: RegisterMechanicDto) {
    const existing = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (existing) throw new ConflictException('شما قبلاً به عنوان مکانیک ثبت‌نام کرده‌اید');
    return this.prisma.mechanic.create({
      data: { ...dto, userId, supportedBrands: dto.supportedBrands ?? [] },
    });
  }

  async getMyProfile(userId: string) {
    const m = await this.prisma.mechanic.findUnique({
      where: { userId },
      include: { services: true },
    });
    if (!m) throw new NotFoundException('پروفایل مکانیک یافت نشد');
    return m;
  }

  async updateMyProfile(userId: string, dto: Partial<RegisterMechanicDto>) {
    const m = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (!m) throw new NotFoundException('پروفایل مکانیک یافت نشد');
    return this.prisma.mechanic.update({ where: { userId }, data: dto });
  }

  // ── Public discovery ─────────────────────────────────────────────
  async findAll(query: MechanicsQueryDto) {
    const page  = Math.max(1, parseInt(query.page  ?? '1'));
    const limit = Math.min(50, parseInt(query.limit ?? '20'));
    const skip  = (page - 1) * limit;

    const where: Prisma.MechanicWhereInput = { status: 'ACTIVE' };
    if (query.city)      where.city          = { contains: query.city, mode: 'insensitive' };
    if (query.mobile)    where.offersMobile  = true;
    if (query.emergency) where.offersEmergency = true;
    if (query.brand) {
      where.supportedBrands = { has: query.brand };
    }

    const [items, total] = await Promise.all([
      this.prisma.mechanic.findMany({
        where, skip, take: limit,
        select: MECHANIC_PUBLIC_SELECT,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.mechanic.count({ where }),
    ]);

    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async findOne(id: string) {
    const m = await this.prisma.mechanic.findUnique({
      where: { id },
      include: {
        services: true,
        user: { select: { fullName: true } },
        slots: {
          where: { isBooked: false, date: { gte: new Date() } },
          orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
          take: 30,
        },
      },
    });
    if (!m) throw new NotFoundException('مکانیک یافت نشد');
    return m;
  }

  // ── Services management ──────────────────────────────────────────
  async addService(userId: string, dto: AddServiceDto) {
    const m = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (!m) throw new NotFoundException('پروفایل مکانیک یافت نشد');
    return this.prisma.mechanicService.create({
      data: { ...dto, mechanicId: m.id },
    });
  }

  async removeService(userId: string, serviceId: string) {
    const m = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (!m) throw new NotFoundException('پروفایل مکانیک یافت نشد');
    const svc = await this.prisma.mechanicService.findUnique({ where: { id: serviceId } });
    if (!svc || svc.mechanicId !== m.id) throw new ForbiddenException();
    await this.prisma.mechanicService.delete({ where: { id: serviceId } });
    return { deleted: true };
  }

  // ── Time slots ───────────────────────────────────────────────────
  async addSlot(userId: string, date: string, startTime: string, endTime: string) {
    const m = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (!m) throw new NotFoundException('پروفایل مکانیک یافت نشد');
    return this.prisma.timeSlot.create({
      data: { mechanicId: m.id, date: new Date(date), startTime, endTime },
    });
  }

  async getMySlots(userId: string) {
    const m = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (!m) throw new NotFoundException('پروفایل مکانیک یافت نشد');
    return this.prisma.timeSlot.findMany({
      where: { mechanicId: m.id },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }
}
