import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { NotificationService } from './notification.service';
import type { CreateNotificationInput } from './schema/create-notification.schema';
import { CreateNotificationSchema } from './schema/create-notification.schema';
import type { UpdateNotificationInput } from './schema/update-notification.schema';
import { UpdateNotificationSchema } from './schema/update-notification.schema';

@ApiTags('Notifications')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Post()
  @ApiOperation({
    summary: 'Create notification',
  })
  create(@Body() body: CreateNotificationInput) {
    const payload = CreateNotificationSchema.parse(body);

    return this.notificationService.create(payload);
  }

  @Get()
  @ApiOperation({
    summary: 'Get current user notifications',
  })
  findAll(@CurrentUser() user: AuthUser) {
    return this.notificationService.findAll(user.id);
  }

  @Get('unread')
  @ApiOperation({
    summary: 'Get unread notifications',
  })
  findUnread(@CurrentUser() user: AuthUser) {
    return this.notificationService.findUnread(user.id);
  }

  @Get('unread/count')
  @ApiOperation({
    summary: 'Get unread notification count',
  })
  getUnreadCount(@CurrentUser() user: AuthUser) {
    return this.notificationService.getUnreadCount(user.id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get notification',
  })
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notificationService.findById(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update notification',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateNotificationInput,
  ) {
    const payload = UpdateNotificationSchema.parse(body);

    return this.notificationService.update(user.id, id, payload);
  }

  @Patch(':id/read')
  @ApiOperation({
    summary: 'Mark notification as read',
  })
  markAsRead(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notificationService.markAsRead(user.id, id);
  }

  @Patch('read-all')
  @ApiOperation({
    summary: 'Mark all notifications as read',
  })
  markAllAsRead(@CurrentUser() user: AuthUser) {
    return this.notificationService.markAllAsRead(user.id);
  }

  @Patch(':id/archive')
  @ApiOperation({
    summary: 'Archive notification',
  })
  archive(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notificationService.archive(user.id, id);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete notification',
  })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notificationService.delete(user.id, id);
  }
}
