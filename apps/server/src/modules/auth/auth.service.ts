import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { ENV } from '../../config/env';
import { authRepository } from './auth.repository';
import { AuthenticationError, ConflictError, ValidationError } from '../../errors/custom-errors';
import { UserRole } from '@prisma/client';

export class AuthService {
  async login(email: string, password: any) {
    const profile = await authRepository.findByEmail(undefined, email);
    if (!profile) {
      throw new AuthenticationError('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, profile.passwordHash);
    if (!isMatch) {
      throw new AuthenticationError('Invalid credentials');
    }

    const userPayload = {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      restaurantId: profile.restaurantId,
      branchId: profile.branchId,
    };

    const accessToken = jwt.sign(userPayload, ENV.JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(userPayload, ENV.JWT_SECRET, { expiresIn: '30d' });

    return {
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
        restaurantId: profile.restaurantId,
        branchId: profile.branchId,
      },
      accessToken,
      refreshToken,
    };
  }

  async registerUser(data: any) {
    if (!data.email || typeof data.email !== 'string') {
      throw new ValidationError('Valid email is required');
    }
    if (!data.password || typeof data.password !== 'string') {
      throw new ValidationError('Valid password is required');
    }
    if (!data.fullName || typeof data.fullName !== 'string') {
      throw new ValidationError('Valid full name is required');
    }

    const existing = await authRepository.findByEmail(undefined, data.email);
    if (existing) {
      throw new ConflictError('Email is already registered');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);
    const id = data.id || crypto.randomUUID();

    const roleValue = data.role ? data.role.toUpperCase() : 'CUSTOMER';
    if (!Object.values(UserRole).includes(roleValue as UserRole)) {
      throw new ValidationError(`Invalid role: ${data.role}`);
    }

    const profile = await authRepository.createProfile(undefined, {
      ...data,
      id,
      passwordHash,
      role: roleValue as UserRole,
    });

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      role: profile.role,
    };
  }

  async refreshToken(token: string) {
    try {
      const decoded = jwt.verify(token, ENV.JWT_SECRET) as any;
      const userPayload = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        restaurantId: decoded.restaurantId,
        branchId: decoded.branchId,
      };

      const accessToken = jwt.sign(userPayload, ENV.JWT_SECRET, { expiresIn: '15m' });
      return { accessToken };
    } catch (e) {
      throw new AuthenticationError('Invalid or expired refresh token');
    }
  }
}
