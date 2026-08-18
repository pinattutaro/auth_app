export type LoginInput = 
{
    authType: "credential";
    email: string;
    password: string;
    ipAddress?: string;
    userAgent?: string;
} | {
    authType: "oauth";
    provider: string;
    idToken: string;
    ipAddress?: string;
    userAgent?: string;
};

export type LoginOutput = {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    user: {
        username: string;
        avatarUrl: string | null;
        name: string;
    }
}

export type RefreshInput = {
    refreshToken: string;
    ipAddress?: string;
    userAgent?: string;
}

export type SignupInput = 
{
    authType: "credential";
    email: string;
    password: string;
    name?: string;
    ipAddress?: string;
    userAgent?: string;
} | {
    authType: "oauth";
    provider: string;
    idToken: string;
    ipAddress?: string;
    userAgent?: string;
};

export type getMeOutput = {
    username: string;
    name: string;
    avatarUrl: string | null;
    email: string;
}