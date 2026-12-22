import "server-only";

/**
 * Server-side configuration. Every integration is optional at boot so the site can run
 * (and build) before all keys exist; callers check `isConfigured(...)` and degrade clearly.
 */
function read(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

/** Hosting dashboards invite filling in optional values with anything; an unusable one counts as empty. */
function readUnless(name: string, unusable: RegExp): string | undefined {
  const value = read(name);
  if (!value || !unusable.test(value)) return value;
  console.warn(`[env] ${name} is ignored: the value cannot be valid`);
  return undefined;
}

// Resend only sends from a verified domain, which a public mailbox can never be.
const PUBLIC_MAILBOX = /@(gmail\.com|abv\.bg|yahoo\.[a-z.]+|outlook\.com|hotmail\.com)>?$/i;

export const env = {
  supabaseUrl: read("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseServiceRoleKey: read("SUPABASE_SERVICE_ROLE_KEY"),

  cloudinaryUrl: read("CLOUDINARY_URL"),
  cloudinaryCloudName: read("NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME"),

  resendApiKey: read("RESEND_API_KEY"),
  resendFrom: readUnless("RESEND_FROM_EMAIL", PUBLIC_MAILBOX) ?? "Seraphè <onboarding@resend.dev>",
  contactEmail: read("CONTACT_EMAIL"),
  ordersEmail: read("ORDERS_EMAIL"),

  adminPassword: read("ADMIN_PASSWORD"),
  adminSessionSecret: read("ADMIN_SESSION_SECRET"),

  econtEnv: read("ECONT_ENV") === "production" ? "production" : "demo",
  econtUsername: read("ECONT_USERNAME"),
  econtPassword: read("ECONT_PASSWORD"),
  econtSenderName: read("ECONT_SENDER_NAME"),
  econtSenderPhone: read("ECONT_SENDER_PHONE"),
  econtSenderOfficeCode: read("ECONT_SENDER_OFFICE_CODE"),
  econtCdAgreementNum: readUnless("ECONT_CD_AGREEMENT_NUM", /@/),
} as const;

export const isConfigured = {
  supabase: () => Boolean(env.supabaseUrl && env.supabaseServiceRoleKey),
  cloudinary: () => Boolean(env.cloudinaryUrl && env.cloudinaryCloudName),
  resend: () => Boolean(env.resendApiKey),
  admin: () => Boolean(env.adminPassword && env.adminSessionSecret && env.adminSessionSecret.length >= 32),
  econt: () => Boolean(env.econtUsername && env.econtPassword),
};
