import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  findAllForUser(userId: string) {
    return this.prisma.vehicle.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneForUser(userId: string, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    if (vehicle.userId !== userId) {
      // 404 instead of 403 here would also be defensible (avoids confirming
      // the id exists), but 403 is clearer for a user's own garage UI.
      throw new ForbiddenException('You do not own this vehicle');
    }

    return vehicle;
  }

  create(userId: string, dto: CreateVehicleDto) {
    return this.prisma.vehicle.create({
      data: { ...dto, userId },
    });
  }

  async update(userId: string, vehicleId: string, dto: UpdateVehicleDto) {
    await this.findOneForUser(userId, vehicleId); // ownership + existence check

    return this.prisma.vehicle.update({
      where: { id: vehicleId },
      data: dto,
    });
  }

  async remove(userId: string, vehicleId: string) {
    await this.findOneForUser(userId, vehicleId);

    await this.prisma.vehicle.delete({ where: { id: vehicleId } });

    return { id: vehicleId, deleted: true };
  }
}
