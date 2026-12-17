import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as verifyEmail } from "@/app/api/auth/verify-email/route";
import { latestTokenFor } from "./email-outbox";
import { jsonRequest, sessionCookieFrom } from "./requests";

export const PASSWORD = "Mehendi2027";

function nameFromEmail(email: string): string {
  const local = email.split("@")[0];
  // rahul -> Rahul Sharma, priya -> Priya Sharma, etc.
  const capitalized = local.charAt(0).toUpperCase() + local.slice(1);
  return `${capitalized} Sharma`;
}

export function registerAccount(email: string, password = PASSWORD) {
  return register(
    jsonRequest("/api/auth/register", {
      fullName: nameFromEmail(email),
      email,
      password,
    }),
  );
}

/** Registers, verifies through the emailed link and returns the account email. */
export async function createVerifiedAccount(
  email: string,
  password = PASSWORD,
) {
  const created = await registerAccount(email, password);
  if (created.status !== 201) throw new Error(`register: ${created.status}`);
  const verified = await verifyEmail(
    jsonRequest("/api/auth/verify-email", { token: latestTokenFor(email) }),
  );
  if (verified.status !== 200) throw new Error(`verify: ${verified.status}`);
  return email;
}

/** Signs in and returns the session cookie for later requests. */
export async function loginAs(email: string, password = PASSWORD, ip?: string) {
  const response = await login(
    jsonRequest("/api/auth/login", { email, password }, { ip }),
  );
  if (response.status !== 200) throw new Error(`login: ${response.status}`);
  const cookie = sessionCookieFrom(response);
  if (!cookie) throw new Error("login: no cookie");
  return cookie;
}
