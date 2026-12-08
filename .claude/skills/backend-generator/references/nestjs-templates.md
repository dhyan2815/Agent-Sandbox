# NestJS Code Generation Templates

This reference contains the exact code templates used to generate NestJS files
during the backend-generator pipeline. Each template has placeholder markers
(`[EntityName]`, `[entity_name]`, etc.) that are replaced with entity-specific values.

---

## Naming Convention Reference

| Context | Convention | Example |
|---------|-----------|---------|
| Prisma model | PascalCase | `User`, `OrderItem` |
| File name | kebab-case | `user-core.service.ts`, `order-item.controller.ts` |
| Class name | PascalCase + suffix | `UserCoreService`, `OrderItemController` |
| Variable/method | camelCase | `findAll`, `createUser` |
| DTO class | PascalCase | `CreateUserDto`, `UpdateOrderDto` |
| RO class | PascalCase + RO | `UserRO`, `UserListRO` |
| Module folder | kebab-case | `user-core/`, `order-item/` |
| Enum value | UPPER_SNAKE_CASE | `PENDING`, `SUPER_ADMIN` |
| Table/collection | snake_case | `order_items`, `api_activity` |
| Route path | kebab-case plural | `/users`, `/order-items` |

---

## 1. Core Module Template

```typescript
// src/core/[entity-name]-core/[entity-name]-core.module.ts

import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/shared/modules/prisma/prisma.module';
import { [EntityName]CoreService } from './[entity-name]-core.service';

@Module({
  imports: [PrismaModule],
  providers: [[EntityName]CoreService],
  exports: [[EntityName]CoreService],
})
export class [EntityName]CoreModule {}
```

---

## 2. Core Service Template

```typescript
// src/core/[entity-name]-core/[entity-name]-core.service.ts

import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/modules/prisma/prisma.service';
import { BaseQueryCoreService } from 'src/shared/services/base-query-core.service';

@Injectable()
export class [EntityName]CoreService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── List with filtering, pagination, sorting ────────────────────────────
  async findAll(query: any) {
    const prismaQuery = BaseQueryCoreService.generatePrismaQuery(query);
    const [data, total] = await Promise.all([
      this.prisma.[entityNameCamel].findMany({
        ...prismaQuery,
        where: {
          ...prismaQuery.where,
          deleted_at: null,                // Soft delete filter
        },
      }),
      this.prisma.[entityNameCamel].count({
        where: {
          ...prismaQuery.where,
          deleted_at: null,
        },
      }),
    ]);
    return { data, total };
  }

  // ─── Find single by ID ──────────────────────────────────────────────────
  async findOne(id: string, include?: Record<string, boolean>) {
    return this.prisma.[entityNameCamel].findFirst({
      where: { id, deleted_at: null },
      ...(include && { include }),
    });
  }

  // ─── Create ──────────────────────────────────────────────────────────────
  async create(data: any) {
    return this.prisma.[entityNameCamel].create({ data });
  }

  // ─── Update ──────────────────────────────────────────────────────────────
  async update(id: string, data: any) {
    return this.prisma.[entityNameCamel].update({
      where: { id },
      data,
    });
  }

  // ─── Soft Delete ─────────────────────────────────────────────────────────
  async delete(id: string) {
    return this.prisma.[entityNameCamel].update({
      where: { id },
      data: { deleted_at: new Date() },
    });
  }

  // ─── Hard Delete (use only if spec explicitly requires) ──────────────────
  async hardDelete(id: string) {
    return this.prisma.[entityNameCamel].delete({
      where: { id },
    });
  }

  // ─── State Transition (if entity has state machine) ──────────────────────
  // Generate one method per transition defined in the API spec:
  //
  // async [transitionName](id: string) {
  //   const record = await this.findOne(id);
  //   if (!record) throw new NotFoundException('[EntityName] not found');
  //   if (![VALID_SOURCE_STATES].includes(record.status)) {
  //     throw new BadRequestException(
  //       `Cannot [transition] from status ${record.status}`
  //     );
  //   }
  //   return this.update(id, { status: [TARGET_STATE] });
  // }
}
```

---

## 3. Feature Module Template

```typescript
// src/modules/[domain]/[feature]/[feature].module.ts

import { Module } from '@nestjs/common';
import { [EntityName]CoreModule } from 'src/core/[entity-name]-core/[entity-name]-core.module';
import { [EntityName]Service } from './[feature].service';
import { [EntityName]Controller } from './[feature].controller';

@Module({
  imports: [[EntityName]CoreModule],
  providers: [[EntityName]Service],
  controllers: [[EntityName]Controller],
})
export class [EntityName]Module {}
```

---

## 4. Feature Service Template

```typescript
// src/modules/[domain]/[feature]/[feature].service.ts

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { [EntityName]CoreService } from 'src/core/[entity-name]-core/[entity-name]-core.service';
import { Create[EntityName]Dto } from './dto/create-[entity-name].dto';
import { Update[EntityName]Dto } from './dto/update-[entity-name].dto';
import { Query[EntityName]Dto } from './dto/query-[entity-name].dto';

@Injectable()
export class [EntityName]Service {
  constructor(private readonly [entityNameCamel]Core: [EntityName]CoreService) {}

  // ─── List ────────────────────────────────────────────────────────────────
  async findAll(query: Query[EntityName]Dto) {
    const { data, total } = await this.[entityNameCamel]Core.findAll(query);
    return {
      total,
      hasMany: data.length < total,
      count: data.length,
      data,
    };
  }

  // ─── Find One ────────────────────────────────────────────────────────────
  async findOne(id: string) {
    const record = await this.[entityNameCamel]Core.findOne(id);
    if (!record) {
      throw new NotFoundException('[EntityName] not found');
    }
    return record;
  }

  // ─── Create ──────────────────────────────────────────────────────────────
  async create(dto: Create[EntityName]Dto) {
    // Add business logic validations here:
    // - Check for duplicates (if spec requires unique fields)
    // - Validate references (if spec requires FK existence checks)
    // - Apply business rules from API spec

    const record = await this.[entityNameCamel]Core.create(dto);

    // Add side effects here:
    // - Send email notification
    // - Trigger queue job
    // - Log audit event

    return record;
  }

  // ─── Update ──────────────────────────────────────────────────────────────
  async update(id: string, dto: Update[EntityName]Dto) {
    // Verify record exists
    await this.findOne(id);

    // Add business logic validations here

    const record = await this.[entityNameCamel]Core.update(id, dto);

    // Add side effects here

    return record;
  }

  // ─── Delete ──────────────────────────────────────────────────────────────
  async delete(id: string) {
    // Verify record exists
    await this.findOne(id);

    // Add pre-delete business logic:
    // - Check for dependent records
    // - Cancel related pending operations

    await this.[entityNameCamel]Core.delete(id);
    return { deleted: true };
  }

  // ─── State Transitions (if entity has state machine) ─────────────────────
  // Generate one method per transition:
  //
  // async [transitionName](id: string) {
  //   const record = await this.findOne(id);
  //   // Validate current state allows this transition
  //   // Apply business rules
  //   const updated = await this.[entityNameCamel]Core.[transitionName](id);
  //   // Trigger side effects (notifications, queue jobs)
  //   return updated;
  // }
}
```

---

## 5. Feature Controller Template

```typescript
// src/modules/[domain]/[feature]/[feature].controller.ts

import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { [EntityName]Service } from './[feature].service';
import { Create[EntityName]Dto } from './dto/create-[entity-name].dto';
import { Update[EntityName]Dto } from './dto/update-[entity-name].dto';
import { Query[EntityName]Dto } from './dto/query-[entity-name].dto';
import { CustomApiResponse } from 'src/shared/decorators/api-response.decorator';
import { [EntityName]RO } from './ro/[entity-name].ro';
import { [EntityName]ListRO } from './ro/[entity-name]-list.ro';

@ApiTags('[Entity Name]')
@Controller('[entity-route-path]')
export class [EntityName]Controller {
  constructor(private readonly [entityNameCamel]Service: [EntityName]Service) {}

  // ─── GET /[route] — List with pagination, filter, sort ───────────────────
  @Get()
  @CustomApiResponse({
    description: 'List [entity name]s with pagination and filtering',
    type: [EntityName]ListRO,
    isCreated: false,
    isBadRequest: true,
    isAuthorization: true,
  })
  findAll(@Query() query: Query[EntityName]Dto) {
    return this.[entityNameCamel]Service.findAll(query);
  }

  // ─── GET /[route]/:id — Fetch single ─────────────────────────────────────
  @Get(':id')
  @CustomApiResponse({
    description: 'Get [entity name] by ID',
    type: [EntityName]RO,
    isCreated: false,
    isBadRequest: true,
    isAuthorization: true,
  })
  findOne(@Param('id') id: string) {
    return this.[entityNameCamel]Service.findOne(id);
  }

  // ─── POST /[route] — Create ──────────────────────────────────────────────
  @Post()
  @CustomApiResponse({
    description: 'Create a new [entity name]',
    type: [EntityName]RO,
    isCreated: true,
    isBadRequest: true,
    isAuthorization: true,
  })
  create(@Body() dto: Create[EntityName]Dto) {
    return this.[entityNameCamel]Service.create(dto);
  }

  // ─── PATCH /[route]/:id — Partial update ─────────────────────────────────
  @Patch(':id')
  @CustomApiResponse({
    description: 'Update an existing [entity name]',
    type: [EntityName]RO,
    isCreated: false,
    isBadRequest: true,
    isAuthorization: true,
  })
  update(@Param('id') id: string, @Body() dto: Update[EntityName]Dto) {
    return this.[entityNameCamel]Service.update(id, dto);
  }

  // ─── DELETE /[route]/:id — Soft delete ───────────────────────────────────
  @Delete(':id')
  @CustomApiResponse({
    description: 'Delete a [entity name]',
    isCreated: false,
    isBadRequest: true,
    isAuthorization: true,
  })
  delete(@Param('id') id: string) {
    return this.[entityNameCamel]Service.delete(id);
  }

  // ─── POST /[route]/:id/[transition] — State transition ──────────────────
  // Generate one endpoint per state transition from the API spec:
  //
  // @Post(':id/[transition-name]')
  // @CustomApiResponse({
  //   description: '[Transition description]',
  //   type: [EntityName]RO,
  //   isCreated: false,
  //   isBadRequest: true,
  //   isAuthorization: true,
  // })
  // [transitionName](@Param('id') id: string) {
  //   return this.[entityNameCamel]Service.[transitionName](id);
  // }
}
```

---

## 6. DTO Templates

### 6.1 Create DTO

```typescript
// src/modules/[domain]/[feature]/dto/create-[entity-name].dto.ts

import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsBoolean,
  IsUUID,
  MinLength,
  MaxLength,
  Min,
  Max,
} from 'class-validator';

export class Create[EntityName]Dto {
  // ─── Required string field ───────────────────────────────────────────────
  @ApiProperty({ description: '[description from spec]' })
  @IsString()
  @IsNotEmpty()
  @MaxLength([max_length])           // If spec defines max length
  [field_name]: string;

  // ─── Required email field ────────────────────────────────────────────────
  @ApiProperty({ description: '[description from spec]' })
  @IsEmail()
  @IsNotEmpty()
  [field_name]: string;

  // ─── Required enum field ─────────────────────────────────────────────────
  @ApiProperty({
    description: '[description from spec]',
    enum: [EnumName],
  })
  @IsEnum([EnumName])
  @IsNotEmpty()
  [field_name]: [EnumName];

  // ─── Required integer field ──────────────────────────────────────────────
  @ApiProperty({ description: '[description from spec]' })
  @IsInt()
  @Min([min_value])                  // If spec defines min
  @Max([max_value])                  // If spec defines max
  [field_name]: number;

  // ─── Required boolean field ──────────────────────────────────────────────
  @ApiProperty({ description: '[description from spec]' })
  @IsBoolean()
  [field_name]: boolean;

  // ─── Required UUID reference (FK) ────────────────────────────────────────
  @ApiProperty({ description: '[description from spec]' })
  @IsUUID()
  @IsNotEmpty()
  [relation_id]: string;

  // ─── Optional field ──────────────────────────────────────────────────────
  @ApiProperty({ description: '[description from spec]', required: false })
  @IsOptional()
  @IsString()
  [field_name]?: string;

  // Do NOT include: id, created_at, updated_at, deleted_at
  // Do NOT include: fields marked "Editable: no" in spec
  // Do NOT include: system-generated fields
}
```

### 6.2 Update DTO

```typescript
// src/modules/[domain]/[feature]/dto/update-[entity-name].dto.ts

import { PartialType } from '@nestjs/swagger';
import { Create[EntityName]Dto } from './create-[entity-name].dto';

export class Update[EntityName]Dto extends PartialType(Create[EntityName]Dto) {
  // PartialType makes all fields from Create[EntityName]Dto optional
  // Add any update-only fields here:

  // If some fields should NOT be updatable, create a custom class instead:
  // Do NOT extend PartialType — list only the editable fields manually
}
```

### 6.3 Query DTO (for List endpoints)

```typescript
// src/modules/[domain]/[feature]/dto/query-[entity-name].dto.ts

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { BaseQueryCoreDto } from 'src/shared/dto/base-query-core.dto';

export class Query[EntityName]Dto extends BaseQueryCoreDto {
  // BaseQueryCoreDto already includes:
  //   skip, take, orderBy, include, search_column, search

  // Add entity-specific filter fields:

  @ApiPropertyOptional({ description: 'Filter by status' })
  @IsOptional()
  @IsEnum([StatusEnum])
  status?: [StatusEnum];

  @ApiPropertyOptional({ description: 'Filter by [field]' })
  @IsOptional()
  @IsString()
  [filter_field]?: string;
}
```

---

## 7. Response Object (RO) Templates

### 7.1 Single Entity RO

```typescript
// src/modules/[domain]/[feature]/ro/[entity-name].ro.ts

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class [EntityName]RO {
  @ApiProperty({ description: 'Unique identifier' })
  id: string;

  // List all entity fields with @ApiProperty:
  @ApiProperty({ description: '[field description]' })
  [field_name]: [type];

  @ApiPropertyOptional({ description: '[optional field description]' })
  [field_name]?: [type];

  @ApiProperty({ description: 'Record creation timestamp' })
  created_at: Date;

  @ApiProperty({ description: 'Record last update timestamp' })
  updated_at: Date;
}
```

### 7.2 List RO

```typescript
// src/modules/[domain]/[feature]/ro/[entity-name]-list.ro.ts

import { ApiProperty } from '@nestjs/swagger';
import { [EntityName]RO } from './[entity-name].ro';

export class [EntityName]ListRO {
  @ApiProperty({ description: 'Total number of records matching the query' })
  total: number;

  @ApiProperty({ description: 'Whether there are more records beyond this page' })
  hasMany: boolean;

  @ApiProperty({ description: 'Number of records in this response' })
  count: number;

  @ApiProperty({ type: [[EntityName]RO], description: 'List of [entity name]s' })
  data: [EntityName]RO[];
}
```

---

## 8. Auth Module Templates

### 8.1 Auth Controller

```typescript
// src/modules/auth/auth.controller.ts

import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { SkipThrottle } from 'src/shared/decorators/skip-throttle.decorator';
import { JwtAuthGuard } from 'src/shared/guards/jwt-auth.guard';
import { Public } from 'src/shared/decorators/public.decorator';
import { CustomApiResponse } from 'src/shared/decorators/api-response.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @CustomApiResponse({
    description: 'Authenticate user and return tokens',
    isCreated: false,
    isBadRequest: true,
  })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('register')
  @CustomApiResponse({
    description: 'Register a new user',
    isCreated: true,
    isBadRequest: true,
  })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('token/refresh')
  @CustomApiResponse({
    description: 'Refresh access token',
    isCreated: false,
    isBadRequest: true,
  })
  refreshToken(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  @CustomApiResponse({
    description: 'Get current authenticated user profile',
    isCreated: false,
    isAuthorization: true,
  })
  getMe(@Request() req: any) {
    return this.authService.getMe(req.user.id);
  }
}
```

### 8.2 Auth Service (skeleton)

```typescript
// src/modules/auth/auth.service.ts

import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserCoreService } from 'src/core/user-core/user-core.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly userCore: UserCoreService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.userCore.findByEmail(dto.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isMatch = await bcrypt.compare(dto.password, user.password_hash);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    return this.generateTokens(user);
  }

  async register(dto: RegisterDto) {
    // Check if email already exists
    const existing = await this.userCore.findByEmail(dto.email);
    if (existing) throw new BadRequestException('Email already registered');

    const password_hash = await bcrypt.hash(dto.password, 10);
    const user = await this.userCore.create({
      ...dto,
      password_hash,
    });

    // Side effects: send welcome email, etc.

    return this.generateTokens(user);
  }

  async refreshToken(dto: RefreshTokenDto) {
    try {
      const payload = this.jwtService.verify(dto.refresh_token);
      const user = await this.userCore.findOne(payload.sub);
      if (!user) throw new UnauthorizedException('User not found');
      return { access: this.jwtService.sign({ sub: user.id, email: user.email }) };
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async getMe(userId: string) {
    const user = await this.userCore.findOne(userId);
    if (!user) throw new UnauthorizedException('User not found');
    // Return user without password_hash
    const { password_hash, ...result } = user as any;
    return result;
  }

  private generateTokens(user: any) {
    const payload = { sub: user.id, email: user.email };
    return {
      access: this.jwtService.sign(payload, { expiresIn: '15m' }),
      refresh: this.jwtService.sign(payload, { expiresIn: '7d' }),
    };
  }
}
```

---

## 9. Permission Guard Template

```typescript
// src/shared/guards/permission.guard.ts

import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSION_DATA_TYPE } from 'src/keys';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      'permissions',
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.permissions) return false;

    return requiredPermissions.some((permission) =>
      user.permissions.includes(permission),
    );
  }
}
```

### Permission Decorator

```typescript
// src/shared/decorators/permissions.decorator.ts

import { SetMetadata } from '@nestjs/common';

export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata('permissions', permissions);
```

### Usage in Controller

```typescript
@RequirePermissions(PERMISSION_GROUPS.SUPER_ADMIN, PERMISSION_GROUPS.ADMIN)
@Get('admin/users')
findAllUsers() { ... }
```

---

## 10. Seed Module Template

```typescript
// src/modules/seed/seed.module.ts

import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/shared/modules/prisma/prisma.module';
import { SeedService } from './seed.service';

@Module({
  imports: [PrismaModule],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
```

```typescript
// src/modules/seed/seed.service.ts

import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaService } from 'src/shared/modules/prisma/prisma.service';
import { PERMISSION_GROUPS } from 'src/keys';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedPermissions();
  }

  private async seedPermissions() {
    this.logger.log('Seeding permissions...');

    const permissionGroups = Object.values(PERMISSION_GROUPS);

    for (const group of permissionGroups) {
      const existing = await this.prisma.permissionGroup.findFirst({
        where: { name: group },
      });
      if (!existing) {
        await this.prisma.permissionGroup.create({
          data: { name: group },
        });
        this.logger.log(`Created permission group: ${group}`);
      }
    }

    this.logger.log('Permission seeding complete.');
  }
}
```

---

## 11. PrismaModule Template

```typescript
// src/shared/modules/prisma/prisma.module.ts

import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

```typescript
// src/shared/modules/prisma/prisma.service.ts

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

---

## 12. Keys Template (constants file)

```typescript
// src/keys.ts

// ─── Environment ───────────────────────────────────────────────────────────
export const ENV = process.env.ENV || 'development';

// ─── Pagination ────────────────────────────────────────────────────────────
export const MAX_FIND_ALL_LIMIT = 50;

// ─── Date Settings ─────────────────────────────────────────────────────────
export const DATE_SETTINGS = {
  DEFAULT_TZ: 'UTC',
  DATE_FORMAT: 'yyyy-MM-dd',
  TIME_FORMAT: 'HH:mm:ss',
  DATE_TIME_FORMAT: 'yyyy-MM-dd HH:mm:ss',
  MONTH_FORMAT: 'MM',
  YEAR_FORMAT: 'yyyy',
  CSV_DATE_FORMAT: 'dd-MMM-yyyy',
};

// ─── OTP Settings ──────────────────────────────────────────────────────────
export const OTP_SETTINGS = {
  LENGTH: 6,
  EXPIRY_MINUTES: 5,
  DEFAULT_DEV_OTP: '987654',
};
export const SEND_OTP = process.env.SEND_OTP === 'true';

// ─── Token Settings ───────────────────────────────────────────────────────
export const TOKEN_SETTINGS = {
  INVITATION_LENGTH: 64,
  INVITATION_EXPIRY_MINUTES: 2880,    // 48 hours
  RESET_PASSWORD_LENGTH: 64,
  RESET_PASSWORD_EXPIRY_MINUTES: 5,
};

// ─── Queue Settings ────────────────────────────────────────────────────────
export const DEFAULT_QUEUE_SETTINGS = {
  redis: {
    host: process.env.REDIS_DB_HOST,
    port: parseInt(process.env.REDIS_DB_PORT || '6379'),
    username: process.env.REDIS_DB_USERNAME,
    password: process.env.REDIS_DB_PASSWORD,
    db: parseInt(process.env.REDIS_DB_NAME || '0'),
  },
  prefix: '{charlie}',
  defaultJobOptions: {
    removeOnComplete: true,
  },
};

// ─── Permission Groups ────────────────────────────────────────────────────
// Generated from API spec permission matrix:
export const PERMISSION_GROUPS = {
  // [Replace with actual permission groups from API spec]
  // SUPER_ADMIN: 'SUPER_ADMIN_PERMISSION_GROUP',
  // ADMIN:       'ADMIN_PERMISSION_GROUP',
  // MANAGER:     'MANAGER_PERMISSION_GROUP',
  // VIEWER:      'VIEWER_PERMISSION_GROUP',
} as const;

// ─── Permission Actions ───────────────────────────────────────────────────
export enum PERMISSION_DATA_TYPE {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  VIEW = 'VIEW',
}

// ─── Status Enums ──────────────────────────────────────────────────────────
// Generated from API spec entity state machines:
// export enum [EntityName]Status { ... }

// ─── Logger Settings ──────────────────────────────────────────────────────
export const ExcludeRouteLog: string[] = [];

// ─── Security ──────────────────────────────────────────────────────────────
export const BCRYPT_SALT_ROUNDS = 10;
```
