import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const BOOKING_INCLUDE = {
  mechanic: {
    select: {
      id: true, shopName: true, phone: true, city: true, avatarUrl: true,
      user: { select: { fullName: true } },
    },
  },
  slot: true,
} as const;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  // ── Customer: create a booking ───────────────────────────────────
  async create(customerId: string, dto: CreateBookingDto) {
    const mechanic = await this.prisma.mechanic.findUnique({ where: { id: dto.mechanicId } });
    if (!mechanic || mechanic.status !== 'ACTIVE') {
      throw new NotFoundException('مکانیک یافت نشد یا فعال نیست');
    }

    if (dto.type === 'MOBILE' && !mechanic.offersMobile) {
      throw new BadRequestException('این مکانیک سرویس در محل ارائه نمی‌دهد');
    }
    if (dto.type === 'EMERGENCY' && !mechanic.offersEmergency) {
      throw new BadRequestException('این مکانیک سرویس اضطراری ارائه نمی‌دهد');
    }

    // Reserve time slot if provided
    if (dto.slotId) {
      const slot = await this.prisma.timeSlot.findUnique({ where: { id: dto.slotId } });
      if (!slot || slot.mechanicId !== dto.mechanicId || slot.isBooked) {
        throw new BadRequestException('این بازه زمانی در دسترس نیست');
      }
      await this.prisma.timeSlot.update({ where: { id: dto.slotId }, data: { isBooked: true } });
    }

    return this.prisma.mechanicBooking.create({
      data: {
        customerId,
        mechanicId: dto.mechanicId,
        type: dto.type,
        issueDesc: dto.issueDesc,
        vehicleId: dto.vehicleId,
        slotId: dto.slotId,
        address: dto.address,
        latitude: dto.latitude,
        longitude: dto.longitude,
        notes: dto.notes,
      },
      include: BOOKING_INCLUDE,
    });
  }

  // ── Customer: list own bookings ──────────────────────────────────
  findAllForCustomer(customerId: string) {
    return this.prisma.mechanicBooking.findMany({
      where: { customerId },
      include: BOOKING_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, bookingId: string) {
    const b = await this.prisma.mechanicBooking.findUnique({
      where: { id: bookingId },
      include: {
        ...BOOKING_INCLUDE,
        mechanic: {
          include: { user: { select: { fullName: true } } },
        },
      },
    });
    if (!b) throw new NotFoundException('رزرو یافت نشد');
    // Allow both customer and the mechanic's user to view
    const mechanic = await this.prisma.mechanic.findUnique({ where: { id: b.mechanicId } });
    if (b.customerId !== userId && mechanic?.userId !== userId) {
      throw new ForbiddenException();
    }
    return b;
  }

  // ── Customer: cancel REQUESTED booking ──────────────────────────
  async cancel(customerId: string, bookingId: string) {
    const b = await this.prisma.mechanicBooking.findUnique({ where: { id: bookingId } });
    if (!b) throw new NotFoundException('رزرو یافت نشد');
    if (b.customerId !== customerId) throw new ForbiddenException();
    if (!['REQUESTED', 'ACCEPTED'].includes(b.status)) {
      throw new BadRequestException('این رزرو قابل لغو نیست');
    }
    // Free up slot
    if (b.slotId) {
      await this.prisma.timeSlot.update({ where: { id: b.slotId }, data: { isBooked: false } });
    }
    return this.prisma.mechanicBooking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
      include: BOOKING_INCLUDE,
    });
  }

  // ── Mechanic: list incoming bookings ─────────────────────────────
  async findAllForMechanic(userId: string) {
    const mechanic = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (!mechanic) throw new NotFoundException('پروفایل مکانیک یافت نشد');
    return this.prisma.mechanicBooking.findMany({
      where: { mechanicId: mechanic.id },
      include: {
        slot: true,
        customer: { select: { fullName: true, phone: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ── Mechanic: update booking status ──────────────────────────────
  async updateStatus(userId: string, bookingId: string, status: string) {
    const mechanic = await this.prisma.mechanic.findUnique({ where: { userId } });
    if (!mechanic) throw new ForbiddenException();

    const b = await this.prisma.mechanicBooking.findUnique({ where: { id: bookingId } });
    if (!b || b.mechanicId !== mechanic.id) throw new ForbiddenException();

    const allowed = ['ACCEPTED', 'SCHEDULED', 'MECHANIC_EN_ROUTE', 'IN_SERVICE', 'COMPLETED', 'CANCELLED'];
    if (!allowed.includes(status)) throw new BadRequestException('وضعیت نامعتبر');

    const data: Record<string, unknown> = { status };
    if (status === 'COMPLETED') data.completedAt = new Date();

    return this.prisma.mechanicBooking.update({
      where: { id: bookingId },
      data: data as never,
      include: BOOKING_INCLUDE,
    });
  }
}
