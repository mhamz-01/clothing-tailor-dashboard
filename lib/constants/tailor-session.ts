// Tailor module only: no activity for this long signs the tailor out.
export const TAILOR_IDLE_LIMIT_MS = 45 * 60 * 1000
// The "you will be signed out" notice shows for this long before that.
export const TAILOR_IDLE_WARNING_MS = 60 * 1000
// While the tailor works, the login cookie is renewed at most this often.
export const TAILOR_RENEW_INTERVAL_MS = 60 * 1000
