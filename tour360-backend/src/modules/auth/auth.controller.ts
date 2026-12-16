import { Body, Controller, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import type { RegisterFormValues } from '@tour360/shared-contracts';
import { BaseController } from '../../core/base/base.controller';
import { Public } from '../../core/common/decorators/auth.decorators';
import { AuthPortal, LoginInput } from './auth.model';
import { AuthService } from './auth.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController extends BaseController {
  constructor(private readonly authService: AuthService) {
    super();
  }

  private cookieNameForPortal(portal?: string) {
    return portal === 'admin' || portal === 'guide'
      ? 'tour360_admin_rt'
      : 'tour360_customer_rt';
  }

  @Public()
  @Post('register')
  register(@Body() body: RegisterFormValues) {
    return this.authService.registerCustomer(body);
  }

  @Public()
  @Post('login')
  async login(@Body() body: LoginInput, @Res({ passthrough: true }) res: Response) {
    const result = await this.authService.login(body);
    const cookieName = this.cookieNameForPortal(body.portal);
    res.cookie(cookieName, result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
    });
    return result;
  }

  @Public()
  @Post('refresh-token')
  async refresh(
    @Body() body: { refreshToken?: string; portal?: AuthPortal },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieName = this.cookieNameForPortal(body.portal);
    const token = body.refreshToken ?? req.cookies?.[cookieName];
    const result = await this.authService.refresh(token ?? '');
    res.cookie(cookieName, result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
    });
    return result;
  }

  @Public()
  @Post('logout')
  logout(
    @Body() body: { refreshToken?: string; portal?: 'web' | 'admin' },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookieName = this.cookieNameForPortal(body.portal);
    const token = body.refreshToken ?? req.cookies?.[cookieName];
    res.clearCookie(cookieName, { path: '/api/v1/auth' });
    return this.authService.logout(token);
  }
}
