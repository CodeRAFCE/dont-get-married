/** Organizer login cookie. Holds the signed JWT; never readable by scripts. */
export const SESSION_COOKIE_NAME = "mmm_session";

/** A login lasts 30 days from its last renewal (D-12, agreed 7 Dec 2026). */
export const SESSION_LIFETIME_SECONDS = 30 * 24 * 60 * 60;

/** Renew a login when its token is older than this, so active users stay in. */
export const SESSION_RENEW_AFTER_SECONDS = 24 * 60 * 60;

export const JWT_ISSUER = "make-my-marriage";
export const JWT_AUDIENCE = "make-my-marriage:organizer";

/**
 * Remembers which account this browser just signed up, or was refused login
 * for while unverified, so `/verify-email` can wait for it. Signed, HttpOnly.
 */
export const PENDING_VERIFICATION_COOKIE_NAME = "mmm_verify_pending";
export const PENDING_VERIFICATION_AUDIENCE = "make-my-marriage:verify-pending";
export const PENDING_VERIFICATION_LIFETIME_SECONDS = 24 * 60 * 60;
