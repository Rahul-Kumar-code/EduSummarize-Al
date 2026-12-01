import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

const authSecret = process.env.AUTH_SECRET;
const googleClientId = process.env.AUTH_GOOGLE_ID;
const googleClientSecret = process.env.AUTH_GOOGLE_SECRET;
const authUrl = process.env.AUTH_URL;
const googleProviderConfigured = Boolean(googleClientId && googleClientSecret);

const missingEnvironmentVariables = [
  ["AUTH_SECRET", authSecret],
  ["AUTH_GOOGLE_ID", googleClientId],
  ["AUTH_GOOGLE_SECRET", googleClientSecret],
  ["AUTH_URL", authUrl],
]
  .filter(([, value]) => !value)
  .map(([name]) => name);

if (missingEnvironmentVariables.length > 0) {
  console.error(
    `[auth] Missing environment variables: ${missingEnvironmentVariables.join(", ")}. ` +
      "Add them to frontend/.env.local and restart the Next.js server.",
  );
}

if (authUrl && authUrl !== "http://localhost:3000") {
  console.warn(
    `[auth] AUTH_URL is "${authUrl}". Local Google OAuth requires ` +
      "AUTH_URL=http://localhost:3000.",
  );
}

const providers = googleProviderConfigured
  ? [
      Google({
        clientId: googleClientId,
        clientSecret: googleClientSecret,
      }),
    ]
  : [];

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  secret: authSecret,
  trustHost: true,
  logger: {
    error(error: Error) {
      console.error("[auth] Auth.js error:", error.message, error);
    },
    warn(code) {
      console.warn("[auth] Auth.js warning:", code);
    },
  },
  pages: {
    signIn: "/auth/signin",
  },
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.name = user.name;
        token.email = user.email;
        token.picture = user.image;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.name = token.name ?? session.user.name;
        session.user.email = token.email ?? session.user.email;
        session.user.image = token.picture ?? session.user.image;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      if (url.startsWith(baseUrl)) return url;
      return `${baseUrl}/dashboard`;
    },
    authorized({ auth: session, request }) {
      if (request.nextUrl.pathname.startsWith("/dashboard")) {
        return Boolean(session?.user);
      }
      return true;
    },
  },
});
