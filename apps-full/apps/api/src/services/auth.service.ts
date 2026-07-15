import bcrypt from "bcryptjs";
import { userRepository } from "../repositories/user.repository.js";
import type { RegisterInput } from "../validators/auth.validator.js";
import { ApiError } from "../utils/api-error.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/tokens.js";

function userPayload(user: Awaited<ReturnType<typeof userRepository.findByMobile>>) {
  if (!user) throw new ApiError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  return {
    sub: user.id,
    role: user.role,
    dalalId: user.dalalProfile?.id,
    farmerId: user.farmerProfile?.id,
    buyerId: user.buyerProfile?.id
  };
}

export const authService = {
  async register(input: RegisterInput) {
    const existing = await userRepository.findByMobile(input.mobile);
    if (existing) throw new ApiError(409, "Mobile number is already registered", "USER_EXISTS");

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await userRepository.create({ ...input, password: passwordHash });
    const payload = userPayload(user);
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken({ sub: user.id });
    await userRepository.updateRefreshToken(user.id, await bcrypt.hash(refreshToken, 12));
    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  async login(input: { mobile: string; password: string }) {
    const user = await userRepository.findByMobile(input.mobile);
    if (!user || user.status !== "ACTIVE") throw new ApiError(401, "Invalid credentials", "INVALID_CREDENTIALS");

    const valid = await bcrypt.compare(input.password, user.password);
    if (!valid) throw new ApiError(401, "Invalid credentials", "INVALID_CREDENTIALS");

    const accessToken = signAccessToken(userPayload(user));
    const refreshToken = signRefreshToken({ sub: user.id });
    await userRepository.updateRefreshToken(user.id, await bcrypt.hash(refreshToken, 12));
    await userRepository.updateLastLogin(user.id);
    return { user: sanitizeUser(user), accessToken, refreshToken };
  },

  async logout(userId: string) {
    await userRepository.updateRefreshToken(userId, null);
    return { loggedOut: true };
  },

  async refresh(refreshToken?: string) {
    if (!refreshToken) throw new ApiError(401, "Refresh token required", "REFRESH_TOKEN_REQUIRED");
    const payload = verifyRefreshToken(refreshToken);
    const user = await userRepository.findById(payload.sub);
    if (!user?.refreshToken || user.status !== "ACTIVE") {
      throw new ApiError(401, "Invalid refresh token", "INVALID_REFRESH_TOKEN");
    }

    const valid = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!valid) throw new ApiError(401, "Invalid refresh token", "INVALID_REFRESH_TOKEN");

    const accessToken = signAccessToken(userPayload(user));
    const nextRefreshToken = signRefreshToken({ sub: user.id });
    await userRepository.updateRefreshToken(user.id, await bcrypt.hash(nextRefreshToken, 12));
    return { user: sanitizeUser(user), accessToken, refreshToken: nextRefreshToken };
  },

  async forgotPassword(input: { mobile?: string; email?: string }) {
    return {
      accepted: true,
      delivery: input.mobile ? "MOBILE" : "EMAIL"
    };
  }
};

function sanitizeUser(user: NonNullable<Awaited<ReturnType<typeof userRepository.findByMobile>>>) {
  return {
    id: user.id,
    name: user.name,
    mobile: user.mobile,
    email: user.email,
    role: user.role,
    dalalId: user.dalalProfile?.id,
    farmerId: user.farmerProfile?.id,
    buyerId: user.buyerProfile?.id
  };
}
