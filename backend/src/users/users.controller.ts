import { Controller, Get, Query } from '@nestjs/common';
import { PageQueryDto } from '../common/pagination/page-query.dto.js';
import type { Page } from '../common/pagination/page.type.js';
import type { UserResponseDto } from './dto/user-response.dto.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** FR-5: public; usernames A–Z, ?cursor and ?limit (default 20). */
  @Get()
  list(@Query() query: PageQueryDto): Promise<Page<UserResponseDto>> {
    return this.users.list(query.cursor, query.limit);
  }
}
