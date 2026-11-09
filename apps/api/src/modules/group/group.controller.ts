import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from 'src/common/pipes';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt.auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import {
  AddExpenseSchema,
  AddSettlementSchema,
  CreatePollSchema,
  VoteSchema,
  type AddExpenseInput,
  type AddSettlementInput,
  type CreatePollInput,
  type VoteInput,
} from './group.schema';
import { GroupService } from './group.service';

@ApiTags('Group trips')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard)
@Controller()
export class GroupController {
  constructor(private readonly group: GroupService) {}

  // Members and invites

  @Get('trips/:id/group')
  @ApiOperation({ summary: "The trip's members, and the invite link state" })
  members(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.group.members(user.id, id);
  }

  @Post('trips/:id/invite')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Make an invite link (returned once; an older link stops working)',
  })
  invite(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.group.createInvite(user.id, id);
  }

  @Delete('trips/:id/invite')
  @HttpCode(204)
  @ApiOperation({ summary: 'Turn off the invite link' })
  async uninvite(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.group.revokeInvite(user.id, id);
  }

  @Delete('trips/:id/members/:travelerId')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Remove a member (owner), or leave the trip (self)',
  })
  async remove(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('travelerId') travelerId: string,
  ) {
    await this.group.removeMember(user.id, id, travelerId);
  }

  @Get('invites/:token')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'See the trip an invite link is for' })
  preview(@CurrentUser() user: AuthUser, @Param('token') token: string) {
    return this.group.previewInvite(user.id, token);
  }

  @Post('invites/:token/accept')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Join a trip with an invite link' })
  accept(@CurrentUser() user: AuthUser, @Param('token') token: string) {
    return this.group.acceptInvite(user.id, token);
  }

  // Shared expenses

  @Get('trips/:id/expenses')
  @ApiOperation({ summary: 'Shared expenses, balances and how to settle up' })
  expenses(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.group.expenses(user.id, id);
  }

  @Post('trips/:id/expenses')
  @ApiOperation({ summary: 'Add a shared expense' })
  addExpense(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(AddExpenseSchema)) body: AddExpenseInput,
  ) {
    return this.group.addExpense(user.id, id, body);
  }

  @Post('trips/:id/settlements')
  @ApiOperation({ summary: 'Record someone paying someone back' })
  settle(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(AddSettlementSchema)) body: AddSettlementInput,
  ) {
    return this.group.addSettlement(user.id, id, body);
  }

  @Delete('trips/:id/expenses/:expenseId')
  @ApiOperation({ summary: 'Delete an expense (who added it, or the owner)' })
  deleteExpense(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('expenseId') expenseId: string,
  ) {
    return this.group.deleteExpense(user.id, id, expenseId);
  }

  // Polls

  @Get('trips/:id/polls')
  @ApiOperation({ summary: "The group's polls" })
  polls(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.group.polls(user.id, id);
  }

  @Post('trips/:id/polls')
  @ApiOperation({ summary: 'Ask the group a question' })
  createPoll(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CreatePollSchema)) body: CreatePollInput,
  ) {
    return this.group.createPoll(user.id, id, body);
  }

  @Post('trips/:id/polls/:pollId/vote')
  @HttpCode(200)
  @ApiOperation({ summary: 'Vote (again to change it)' })
  vote(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('pollId') pollId: string,
    @Body(new ZodValidationPipe(VoteSchema)) body: VoteInput,
  ) {
    return this.group.vote(user.id, id, pollId, body.optionId);
  }

  @Post('trips/:id/polls/:pollId/close')
  @HttpCode(200)
  @ApiOperation({ summary: 'Close a poll (who asked, or the owner)' })
  closePoll(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Param('pollId') pollId: string,
  ) {
    return this.group.closePoll(user.id, id, pollId);
  }
}
