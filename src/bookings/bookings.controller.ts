import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingsController {
  constructor(private readonly svc: BookingsService) {}

  // Customer
  @Post()
  create(@CurrentUser('id') userId: string, @Body() dto: CreateBookingDto) {
    return this.svc.create(userId, dto);
  }

  @Get()
  findMine(@CurrentUser('id') userId: string) {
    return this.svc.findAllForCustomer(userId);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.svc.findOne(userId, id);
  }

  @Patch(':id/cancel')
  cancel(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.svc.cancel(userId, id);
  }

  // Mechanic
  @Get('mechanic/incoming')
  mechanicIncoming(@CurrentUser('id') userId: string) {
    return this.svc.findAllForMechanic(userId);
  }

  @Patch('mechanic/:id/status')
  updateStatus(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
    @Body('status') status: string,
  ) {
    return this.svc.updateStatus(userId, id, status);
  }
}
