import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { MediaService } from './media.service';
import type { UpdateMediaInput } from './schema/update-media.schema';
import { UpdateMediaSchema } from './schema/update-media.schema';
import type { UploadMediaInput } from './schema/upload-media.schema';
import { UploadMediaSchema } from './schema/upload-media.schema';

@ApiTags('Media')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 20 * 1024 * 1024,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload media',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        tripId: {
          type: 'string',
        },
        travelerId: {
          type: 'string',
        },
        googlePlaceId: {
          type: 'string',
        },
        activityId: {
          type: 'string',
          description: 'A plan on the trip: where the photo was taken',
        },
        caption: {
          type: 'string',
        },
        takenAt: {
          type: 'string',
          format: 'date-time',
        },
      },
    },
  })
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: 20 * 1024 * 1024,
          }),
          new FileTypeValidator({
            fileType: /(jpe?g|png|webp|heic|heif|mp4|quicktime)$/i,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
    @Body()
    body: UploadMediaInput,
  ) {
    const payload = UploadMediaSchema.parse(body);
    return this.mediaService.upload(user.id, file, payload);
  }

  @Get()
  @ApiOperation({ summary: "Your media, or a trip's with ?tripId=" })
  findAll(@CurrentUser() user: AuthUser, @Query('tripId') tripId?: string) {
    return tripId
      ? this.mediaService.findByTrip(user.id, tripId)
      : this.mediaService.findAll(user.id);
  }

  @Get(':id')
  findById(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.mediaService.findById(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Caption a photo or link it to a place' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: UpdateMediaInput,
  ) {
    return this.mediaService.update(user.id, id, UpdateMediaSchema.parse(body));
  }

  @Delete(':id')
  delete(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.mediaService.delete(user.id, id);
  }
}
