import bcrypt from 'bcrypt';
import crypto, { hash } from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/db';
import { AuthAccountType } from '../../../../generated/prisma/client';
import { HttpError } from '../../middleware/error.middleware';
import {
    generateCodeVerifier,
    generateCodeChallenge,
    generateState,
    getOAuthConfig
} from "./auth.utils";

import type { User } from '../../../../generated/prisma/client';
import type { LoginInput, RefreshInput, SignupInput, LoginOutput, getMeOutput } from "./auth.types";

const env = process.env;

const ACCESS_TOKEN_TTL_SEC = 15 * 60; // 15 minutes
const REFRESH_TOKEN_TTL_DAY = 30; // 30 days

const hashToken = (token: string): string => crypto.createHash("sha256").update(token).digest("hex");

const generateRefreshToken = (): string => crypto.randomBytes(48).toString("hex");

const signAccessToken = (sub: string, sid: string): string => {
    const secret = env.JWT_SECRET;
    if (!secret) throw new HttpError(500, "JWT_SECRET is not defined", "JWT_SECRET_MISSING");
    return jwt.sign({ sub, sid }, secret, { expiresIn: ACCESS_TOKEN_TTL_SEC });
}

const resolveUserByCredential = async (email: string, password: string): Promise<User> => {
    const account = await prisma.authAccount.findFirst({
        where: {
            type: AuthAccountType.CREDENTIAL,
            provider: "local",
            providerUserId: email,
        },
        include: {
            credential: true,
            user: true,
        }
    });

    if (!account?.credential) {
        throw new HttpError(401, "Invalid credentials", "INVALID_CREDENTIALS");
    }
    const ok = await bcrypt.compare(password, account.credential.passwordHash);
    if (!ok) {
        throw new HttpError(401, "Invalid credentials", "INVALID_CREDENTIALS");
    }

    return account.user;
}

// const resolveuserByOAuth = async (provider: string, idToken: string): Promise<User> => {
//     const providerUserId = "extracted-sub-from-id-token";

//     const account = await prisma.authAccount.findUnique({
//         where: {
//             provider_providerUserId: {
//                 provider,
//                 providerUserId,
//             },
//         },
//         include: {
//             user: true,
//         }
//     });

//     if (!account) throw new HttpError(401, "OAuth account is not linked", "OAUTH_ACCOUNT_NOT_LINKED");
//     return account.user;
// }

// export const startOAuthService = async (provider: string) => {
//     let config: ReturnType<typeof getOAuthConfig>;
//     try {
//         config = getOAuthConfig(provider);
//     } catch {
//         throw new HttpError(400, `Unsupported OAuth provider: ${provider}`, "UNSUPPORTED_OAUTH_PROVIDER");
//     }
    
//     const codeVerifier = generateCodeVerifier();
//     const codeChallenge = generateCodeChallenge(codeVerifier);
//     const state = generateState();

//     const params = new URLSearchParams({
//         client_id: config.clientId,
//         redirect_uri: `${env.API_BASE_URL || "http://localhost:3000"}/auth/oauth/callback`,
//         response_type: "code",
//         scope: config.scopes,
//         code_challenge: codeChallenge,
//         code_challenge_method: "S256",
//         state,
//     });

//     const authorizeUrl = `${config.authorizeUrl}?${params.toString()}`;

//     return {
//         authorizeUrl,
//         codeVerifier,
//         state,
//     };
// }

const createAccessToken = async (user: User, ipAddress: string = "unknown", userAgent: string = "unknown"): Promise<LoginOutput> => {
    const refreshToken = generateRefreshToken();
    const refreshTokenHash = hashToken(refreshToken);

    const session = await prisma.session.create({
        data: {
            userId: user.id,
            refreshTokenHash,
            ipAddress: ipAddress ?? "unknown",
            userAgent: userAgent ?? "unknown",
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_DAY * 24 * 60 * 60 * 1000),
        }
    });

    if (!session) throw new HttpError(500, "Session creation failed", "SESSION_CREATION_FAILED");

    const accessTokne = signAccessToken(user.id, session.id);

    return {
        accessToken: accessTokne,
        refreshToken,
        expiresIn: ACCESS_TOKEN_TTL_SEC,
        user: {
            username: user.username,
            avatarUrl: user.avatarUrl,
            name: user.name,
        }
    }
}

export const loginService = async (input: LoginInput): Promise<LoginOutput> => {
    let user: User;
    if (input.authType === "credential") {
        if (!input.email || !input.password) {
            throw new HttpError(400, "Email and password are required", "EMAIL_PASSWORD_REQUIRED");
        }
        user = await resolveUserByCredential(input.email, input.password);
    } else {
        throw new HttpError(501, "OAuth login is not implemented yet", "OAUTH_NOT_IMPLEMENTED");
        // if (!input.provider || !input.idToken) {
        //     throw new HttpError(400, "Provider and idToken are required", "PROVIDER_IDTOKEN_REQUIRED");
        // }
        // user = await resolveuserByOAuth(input.provider, input.idToken);
    }

    const result = await createAccessToken(user, input.ipAddress, input.userAgent);
    // return result;

    const refreshToken = generateRefreshToken();
    const refreshTokenHash = hashToken(refreshToken);

    const session = await prisma.session.create({
        data: {
            userId: user.id,
            refreshTokenHash,
            ipAddress: input.ipAddress ?? "unknown",
            userAgent: input.userAgent ?? "unknown",
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_DAY * 24 * 60 * 60 * 1000),
        },
    });

    const accessToken = signAccessToken(user.id, session.id);

    return {
        accessToken,
        refreshToken,
        expiresIn: ACCESS_TOKEN_TTL_SEC,
        user: {
            username: user.username,
            avatarUrl: user.avatarUrl,
            name: user.name,
        }
    };
}

export const refreshService = async (input: RefreshInput) => {
    console.log("Refreshing token for refreshToken:", input);

    const currentHash = hashToken(input.refreshToken);

    const session = await prisma.session.findUnique({
        where: {
            refreshTokenHash: currentHash,
        },
        include: {
            user: true,
        }
    });

    if (!session) throw new HttpError(401, "Invalid refresh token", "INVALID_REFRESH_TOKEN");
    if (session.revokedAt) throw new HttpError(401, "Session revoked", "SESSION_REVOKED");
    if (session.expiresAt < new Date()) throw new HttpError(401, "Session expired", "SESSION_EXPIRED");

    const newRefreshToken = generateRefreshToken();
    const newHash = hashToken(newRefreshToken);

    const updated = await prisma.session.update({
        where: {
            id: session.id,
        },
        data: {
            refreshTokenHash: newHash,
            lastSeenAt: new Date(),
            ipAddress: input.ipAddress ?? session.ipAddress,
            userAgent: input.userAgent ?? session.userAgent,
        },
    });

    const accessToken = signAccessToken(session.userId, session.id);

    return {
        accessToken,
        refreshToken: newRefreshToken,
        expiresIn: ACCESS_TOKEN_TTL_SEC,
    }
}

export const logoutService = async (input: { refreshToken: string }) => {
    const hash = hashToken(input.refreshToken);

    const session = await prisma.session.findUnique({
        where: {
            refreshTokenHash: hash,
        }
    });

    // if (!session) throw new HttpError(401, "Invalid refresh token", "INVALID_REFRESH_TOKEN");

    if (session) {
        await prisma.session.update({
            where: {
                id: session.id,
            },
            data: {
                revokedAt: new Date(),
            }
        });        
    }

    return { 
        success: true
    };
}

export const getMeService = async (userId: string) => {
    const user = await prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            username: true,
            name: true,
            avatarUrl: true,
            email: true,
        }
    });

    if (!user) throw new HttpError(404, "User not found", "USER_NOT_FOUND");
    return user;
}

const createCredentialUser = async (email: string, password: string, name: string): Promise<User> => {
    const existing = await prisma.user.findUnique({
        where: {
            email,
        }
    });

    if (existing) throw new HttpError(409, "Email is already in use", "EMAIL_ALREADY_IN_USE");

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
        data: {
            email,
            name,
            accounts: {
                create: {
                    type: AuthAccountType.CREDENTIAL,
                    provider: "local",
                    providerUserId: email,
                    credential: {
                        create: {
                            passwordHash,
                        }
                    }
                }
            }
        }
    });

    return user;
}

export const signupService = async (input: SignupInput): Promise<LoginOutput> => {
    let user: User | null = null;

    if (input.authType === "credential") {
        if (!input.email || !input.password || !input.name)  throw new HttpError(400, "Email, password, and name are required", "SIGNUP_FIELDS_REQUIRED");
        user = await createCredentialUser(input.email, input.password, input.name);
    } else  {
        if (!input.provider || !input.idToken) throw new HttpError(400, "Provider and idToken are required", "PROVIDER_IDTOKEN_REQUIRED");
    }

    if (!user) throw new HttpError(500, "User creation failed", "USER_CREATION_FAILED");

    const result = await createAccessToken(user, input.ipAddress, input.userAgent);
    return result;
}