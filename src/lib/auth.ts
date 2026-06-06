import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { rateLimitByIp } from "@/lib/rate-limit";

function createConfig() {
  const db = getDb();
  return {
    adapter: DrizzleAdapter(db),
    session: { strategy: "jwt" as const },
    pages: {
      signIn: "/login",
    },
    providers: [
      Google({
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      }),
      Credentials({
        name: "credentials",
        credentials: {
          email: { label: "Email", type: "email" },
          password: { label: "Password", type: "password" },
        },
        async authorize(credentials) {
          if (!credentials?.email || !credentials?.password) return null;

          const user = await db
            .select()
            .from(users)
            .where(eq(users.email, credentials.email as string))
            .then((r) => r[0]);

          if (!user) return null;

          const valid = await bcrypt.compare(
            credentials.password as string,
            user.passwordHash ?? "",
          );
          if (!valid) return null;

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
          };
        },
      }),
    ],
    callbacks: {
      async jwt({ token, user }: { token: any; user?: any }) {
        if (user) token.id = user.id;
        return token;
      },
      async session({ session, token }: { session: any; token: any }) {
        if (session.user && token.id) {
          session.user.id = token.id as string;
        }
        return session;
      },
    },
  };
}

let _auth: ReturnType<typeof NextAuth> | null = null;

function getAuth() {
  if (!_auth) {
    _auth = NextAuth(createConfig());
  }
  return _auth;
}

export const handlers = {
  GET: async (req: NextRequest) => {
    const auth = getAuth();
    return auth.handlers.GET(req);
  },
  POST: async (req: NextRequest) => {
    const rl = await rateLimitByIp(req, 10, 900);
    if (!rl.success) {
      return NextResponse.json(
        { error: "Too many requests. Try again later." },
        { status: 429 },
      );
    }
    const auth = getAuth();
    return auth.handlers.POST(req);
  },
};

export const signIn = async (...args: Parameters<ReturnType<typeof NextAuth>["signIn"]>) => {
  return getAuth().signIn(...args);
};

export const signOut = async (...args: Parameters<ReturnType<typeof NextAuth>["signOut"]>) => {
  return getAuth().signOut(...args);
};

export const auth = async () => {
  if (!process.env.DATABASE_URL) return null;
  return getAuth().auth();
};
