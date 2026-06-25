import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export interface CurrentUserType {
  id: string;
  email: string;
  name: string;
  role: string;
  familyId: string | null;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): CurrentUserType => {
    const req = ctx.switchToHttp().getRequest<Request & { user: CurrentUserType }>();
    return req.user;
  },
);
