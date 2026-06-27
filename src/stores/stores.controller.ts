import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { StoresService } from './stores.service';
import { CreateStoreDto } from './dto/create-store.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('stores')
export class StoresController {
  constructor(private readonly svc: StoresService) {}

  @Get() findAll() { return this.svc.findAll(); }
  @Get('my') @UseGuards(JwtAuthGuard) getMyStore(@CurrentUser('id') id: string) { return this.svc.getMyStore(id); }
  @Get(':slug') findOne(@Param('slug') slug: string) { return this.svc.findBySlug(slug); }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser('id') ownerId: string, @Body() dto: CreateStoreDto) {
    return this.svc.create(ownerId, dto);
  }
}
