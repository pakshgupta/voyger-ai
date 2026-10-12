import { Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { ConversationService } from './conversation.service';

/** Saved companion conversations. New messages go through `POST /ai/companion`. */
@ApiTags('Conversations')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller('conversations')
export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  @Get()
  @ApiOperation({ summary: 'List my recent conversations' })
  list(@CurrentUser() user: AuthUser) {
    return this.conversationService.list(user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get one of my conversations with its messages' })
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.conversationService.getWithMessages(user.id, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete one of my conversations' })
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.conversationService.remove(user.id, id);
  }
}
