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
import { BookingService } from './booking.service';
import type { CreateBookingInput } from './schema/create-booking.schema';
import { CreateBookingSchema } from './schema/create-booking.schema';
import type { UpdateBookingInput } from './schema/update-booking.schema';
import { UpdateBookingSchema } from './schema/update-booking.schema';

@ApiTags('Bookings')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('bookings')
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  @Post()
  @ApiOperation({
    summary: 'Create booking',
  })
  create(@CurrentUser() user: AuthUser, @Body() body: CreateBookingInput) {
    const payload = CreateBookingSchema.parse(body);

    return this.bookingService.create(user.id, payload);
  }

  @Get('trip/:tripId')
  @ApiOperation({
    summary: 'Get trip bookings',
  })
  findAll(@CurrentUser() user: AuthUser, @Param('tripId') tripId: string) {
    return this.bookingService.findAll(user.id, tripId);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get booking',
  })
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookingService.findById(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update booking',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateBookingInput,
  ) {
    const payload = UpdateBookingSchema.parse(body);

    return this.bookingService.update(user.id, id, payload);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete booking',
  })
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookingService.delete(user.id, id);
  }
}
