import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { AuthenticatedPrincipal } from '../decorators/auth.decorators';
import { PrismaService } from '../../prisma/prisma.service';

const MUTATING_METHODS = new Set(['POST', 'PATCH', 'PUT', 'DELETE']);

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest();
    const method: string = req.method;
    const url: string = req.originalUrl ?? req.url ?? '';

    const shouldAudit =
      MUTATING_METHODS.has(method) &&
      (url.includes('/admin/') || url.includes('/branch/'));

    if (!shouldAudit) return next.handle();

    return next.handle().pipe(
      tap({
        next: () => {
          const user = req.user as AuthenticatedPrincipal | undefined;
          const primaryRole = user?.resolved?.roles?.[0]?.slug ?? null;
          this.prisma.auditLog
            .create({
              data: {
                actorType: user?.userType ?? null,
                actorStaffId: user?.userType === 'staff' ? user.userId : null,
                actorGuideId: user?.userType === 'guide' ? user.userId : null,
                actorRole: primaryRole,
                branchId: user?.resolved?.orgScope?.branchId ?? null,
                action: `${method} ${url.split('?')[0]}`,
                resourceType: url.includes('/roles')
                  ? 'rbac'
                  : url.includes('/submissions')
                    ? 'submission'
                    : url.includes('/destinations')
                      ? 'destination'
                      : url.includes('/branches')
                        ? 'branch'
                        : 'operations',
                resourceId: req.params?.id ?? null,
                diff: req.body ? { payloadKeys: Object.keys(req.body) } : undefined,
                ipAddress: req.ip ?? null,
                userAgent: (req.headers?.['user-agent'] as string) ?? null,
              },
            })
            .catch(() => {});
        },
      }),
    );
  }
}
