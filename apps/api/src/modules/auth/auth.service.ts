import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DataSource, IsNull, Repository } from 'typeorm';
import type { AuthResponse, LoginRequest, RegisterRequest, User } from '@wertbot/contracts';
import type { Env } from '../../config/env';
import { RefreshTokenEntity } from './entities/refresh-token.entity';
import { UserEntity } from './entities/user.entity';
import { generateRefreshToken, hashRefreshToken } from './token-crypto';

const BCRYPT_COST = 12;

export interface SessionMeta {
  userAgent?: string;
}

/** Everything the controller needs: the JSON body plus the raw refresh token for the cookie. */
export interface IssuedSession {
  response: AuthResponse;
  refreshToken: string;
  refreshExpiresAt: Date;
}

const ttlToSeconds = (ttl: string): number => {
  const n = Number.parseInt(ttl, 10);
  const unit = ttl.slice(-1);
  return n * ({ s: 1, m: 60, h: 3600, d: 86400 }[unit] ?? 1);
};

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  /** Compared against when the email doesn't exist, so login timing doesn't reveal registered emails. */
  private readonly dummyHash = bcrypt.hashSync('timing-equaliser-not-a-password', BCRYPT_COST);

  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(RefreshTokenEntity) private readonly tokens: Repository<RefreshTokenEntity>,
    private readonly dataSource: DataSource,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async register(dto: RegisterRequest, meta: SessionMeta): Promise<IssuedSession> {
    const existing = await this.users
      .createQueryBuilder('u')
      .where('lower(u.email) = :email', { email: dto.email })
      .getExists();
    if (existing) throw new ConflictException('An account with this email already exists.');

    const user = await this.users.save(
      this.users.create({
        email: dto.email,
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_COST),
        displayName: dto.displayName ?? null,
      }),
    );
    return this.startSession(user, randomUUID(), meta);
  }

  async login(dto: LoginRequest, meta: SessionMeta): Promise<IssuedSession> {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('lower(u.email) = :email', { email: dto.email })
      .getOne();

    const valid = await bcrypt.compare(dto.password, user?.passwordHash ?? this.dummyHash);
    if (!user || !valid) throw new UnauthorizedException('Email or password is incorrect.');

    return this.startSession(user, randomUUID(), meta);
  }

  /**
   * Rotate: the presented token is revoked and replaced in one transaction.
   * Presenting an already-revoked token means it was stolen or replayed, so the
   * whole family (every device session from that login) is revoked.
   */
  async refresh(rawToken: string | undefined, meta: SessionMeta): Promise<IssuedSession> {
    if (!rawToken) throw new UnauthorizedException('Session expired. Please sign in again.');
    const tokenHash = hashRefreshToken(rawToken);

    return this.dataSource.transaction(async (em) => {
      const current = await em.findOne(RefreshTokenEntity, {
        where: { tokenHash },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current) throw new UnauthorizedException('Session expired. Please sign in again.');

      if (current.revokedAt) {
        await em.update(
          RefreshTokenEntity,
          { familyId: current.familyId, revokedAt: IsNull() },
          { revokedAt: new Date() },
        );
        this.logger.warn(
          { userId: current.userId, familyId: current.familyId },
          'Refresh token reuse detected',
        );
        throw new UnauthorizedException('Session expired. Please sign in again.');
      }
      if (current.expiresAt.getTime() <= Date.now()) {
        throw new UnauthorizedException('Session expired. Please sign in again.');
      }

      const user = await em.findOneOrFail(UserEntity, { where: { id: current.userId } });
      const issued = await this.issue(user, current.familyId, meta, em.getRepository(RefreshTokenEntity));
      await em.update(
        RefreshTokenEntity,
        { id: current.id },
        { revokedAt: new Date(), replacedBy: issued.tokenId },
      );
      return issued.session;
    });
  }

  /** Signs out every device that shares this login. */
  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const token = await this.tokens.findOne({ where: { tokenHash: hashRefreshToken(rawToken) } });
    if (token) {
      await this.tokens.update({ familyId: token.familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
    }
  }

  async me(userId: string): Promise<User> {
    const user = await this.users.findOneByOrFail({ id: userId });
    return this.toDto(user);
  }

  // ── internals ──────────────────────────────────────────────────────────────

  private async startSession(user: UserEntity, familyId: string, meta: SessionMeta): Promise<IssuedSession> {
    return (await this.issue(user, familyId, meta, this.tokens)).session;
  }

  private async issue(
    user: UserEntity,
    familyId: string,
    meta: SessionMeta,
    repo: Repository<RefreshTokenEntity>,
  ): Promise<{ session: IssuedSession; tokenId: string }> {
    const refreshToken = generateRefreshToken();
    const days = this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true });
    const refreshExpiresAt = new Date(Date.now() + days * 86_400_000);

    const saved = await repo.save(
      repo.create({
        userId: user.id,
        familyId,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: refreshExpiresAt,
        userAgent: meta.userAgent?.slice(0, 300) ?? null,
      }),
    );

    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email });
    return {
      tokenId: saved.id,
      session: {
        refreshToken,
        refreshExpiresAt,
        response: {
          accessToken,
          expiresIn: ttlToSeconds(this.config.get('JWT_ACCESS_TTL', { infer: true })),
          user: this.toDto(user),
        },
      },
    };
  }

  private toDto(user: UserEntity): User {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
