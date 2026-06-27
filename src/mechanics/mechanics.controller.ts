import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { MechanicsService } from './mechanics.service';
import { RegisterMechanicDto } from './dto/register-mechanic.dto';
import { MechanicsQueryDto } from './dto/mechanics-query.dto';
import { AddServiceDto } from './dto/add-service.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('mechanics')
export class MechanicsController {
  constructor(private readonly svc: MechanicsService) {}

  // Public discovery
  @Get()         findAll(@Query() q: MechanicsQueryDto) { return this.svc.findAll(q); }
  @Get(':id')    findOne(@Param('id') id: string)       { return this.svc.findOne(id); }

  // Mechanic self-management (all require JWT)
  @Post('register')
  @UseGuards(JwtAuthGuard)
  register(@CurrentUser('id') userId: string, @Body() dto: RegisterMechanicDto) {
    return this.svc.register(userId, dto);
  }

  @Get('me/profile')
  @UseGuards(JwtAuthGuard)
  getMyProfile(@CurrentUser('id') userId: string) {
    return this.svc.getMyProfile(userId);
  }

  @Patch('me/profile')
  @UseGuards(JwtAuthGuard)
  updateMyProfile(@CurrentUser('id') userId: string, @Body() dto: Partial<RegisterMechanicDto>) {
    return this.svc.updateMyProfile(userId, dto);
  }

  @Post('me/services')
  @UseGuards(JwtAuthGuard)
  addService(@CurrentUser('id') userId: string, @Body() dto: AddServiceDto) {
    return this.svc.addService(userId, dto);
  }

  @Delete('me/services/:serviceId')
  @UseGuards(JwtAuthGuard)
  removeService(@CurrentUser('id') userId: string, @Param('serviceId') svcId: string) {
    return this.svc.removeService(userId, svcId);
  }

  @Post('me/slots')
  @UseGuards(JwtAuthGuard)
  addSlot(
    @CurrentUser('id') userId: string,
    @Body('date') date: string,
    @Body('startTime') startTime: string,
    @Body('endTime') endTime: string,
  ) { return this.svc.addSlot(userId, date, startTime, endTime); }

  @Get('me/slots')
  @UseGuards(JwtAuthGuard)
  getSlots(@CurrentUser('id') userId: string) { return this.svc.getMySlots(userId); }
}
