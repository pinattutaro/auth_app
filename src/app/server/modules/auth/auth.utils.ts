import crypto from 'crypto';

export const generateCodeVerifier = (): string => {
    return crypto.randomBytes(32).toString("base64url");
}

export const generateCodeChallenge = (codeVerifier: string): string => {
    return crypto.createHash("sha256").update(codeVerifier).digest("base64url");
} 

export const generateState = (): string => {
    return crypto.randomBytes(32).toString("base64url");
}

const env = process.env;

export const getOAuthConfig = (provider: string) => {
    const configs: Record<string, any> = {
        google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
            authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
            tokenUrl: "https://oauth2.googleapis.com/token",
            userInfoUrl: "https://openidconnect.googleapis.com/v1/userinfo",
            scopes: "openid email profile",
        }
    }

    const config = configs[provider];
    if (!config) {
        throw new Error(`Unsupported OAuth provider: ${provider}`);
    }
    return config;
}