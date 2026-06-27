import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../../generated/prisma/client.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly svc: AdminService) {}

  // Stats
  @Get('stats')
  getStats() { return this.svc.getStats(); }

  // Users
  @Get('users')
  getUsers(@Query('page') page?: string, @Query('limit') limit?: string, @Query('search') search?: string) {
    return this.svc.getUsers(parseInt(page ?? '1'), parseInt(limit ?? '20'), search);
  }

  @Patch('users/:id/role')
  updateRole(@Param('id') id: string, @Body('role') role: UserRole) {
    return this.svc.updateUserRole(id, role);
  }

  @Patch('users/:id/toggle-active')
  toggleActive(@Param('id') id: string) {
    return this.svc.toggleUserActive(id);
  }

  // Stores
  @Get('stores')
  getStores(@Query('status') status?: string) { return this.svc.getStores(status); }

  @Patch('stores/:id/status')
  updateStoreStatus(@Param('id') id: string, @Body('status') status: 'ACTIVE' | 'PENDING' | 'SUSPENDED') {
    return this.svc.updateStoreStatus(id, status);
  }

  // Mechanics
  @Get('mechanics')
  getMechanics(@Query('status') status?: string) { return this.svc.getMechanics(status); }

  @Patch('mechanics/:id/status')
  updateMechanicStatus(@Param('id') id: string, @Body('status') status: 'ACTIVE' | 'PENDING' | 'SUSPENDED') {
    return this.svc.updateMechanicStatus(id, status);
  }

  // Orders
  @Get('orders')
  getOrders(@Query('status') status?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.svc.getOrders(status, parseInt(page ?? '1'), parseInt(limit ?? '20'));
  }

  @Patch('orders/:id/status')
  updateOrderStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('paymentStatus') paymentStatus?: string,
  ) { return this.svc.updateOrderStatus(id, status, paymentStatus); }

  // Categories
  @Get('categories')
  getCategories() { return this.svc.getCategories(); }

  @Post('categories')
  createCategory(@Body() data: { name: string; nameFa: string; slug: string; parentId?: string; iconUrl?: string }) {
    return this.svc.createCategory(data);
  }

  @Patch('categories/:id')
  updateCategory(@Param('id') id: string, @Body() data: { name?: string; nameFa?: string; iconUrl?: string }) {
    return this.svc.updateCategory(id, data);
  }

  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) { return this.svc.deleteCategory(id); }
}
