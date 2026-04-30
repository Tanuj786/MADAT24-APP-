/**
 * MADAT24 API CLIENT v5
 * ─────────────────────────────────────────────────────────
 * LOCAL-FIRST MODE:
 *   • Signup / Login / Forgot-Password ALL work INSTANTLY
 *     with no backend — accounts saved on your phone.
 *   • When a real backend IS running at BASE_URL it is used
 *     automatically (background check, 2-second timeout).
 *
 * To connect your backend:
 *   1. cd madat24-backend-V3 && npm run dev
 *   2. Find your PC IP: Windows → ipconfig | Mac → ifconfig
 *   3. Change BASE_URL below to http://YOUR_IP:4000/api
 *   4. Restart Expo
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

// ─── Change this to your PC's IP when backend is running ─────────
export const BASE_URL = "http://192.168.1.14:4000/api";

// ─── Token helpers ────────────────────────────────────────────────
export const saveToken  = (t: string) => AsyncStorage.setItem("madat24_token", t);
export const clearToken = ()          => AsyncStorage.removeItem("madat24_token");
export const getToken   = ()          => AsyncStorage.getItem("madat24_token");

// ─── Local account storage keys ──────────────────────────────────
const ACCS_KEY = "madat24_accounts_v2";
const OTPS_KEY = "madat24_otps_v2";

// ─── Backend availability (non-blocking, cached) ──────────────────
let _backendOk   = false;
let _checkedAt   = 0;

/** Fire-and-forget backend check. Never blocks auth. */
function checkBackend() {
  const now = Date.now();
  if (now - _checkedAt < 20000) return; // recheck every 20s
  _checkedAt = now;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 2000);
  fetch(BASE_URL.replace("/api", "") + "/health", { signal: controller.signal })
    .then(r => { _backendOk = r.ok; })
    .catch(() => { _backendOk = false; })
    .finally(() => clearTimeout(t));
}

// ─── Raw HTTP call (only used when _backendOk is true) ───────────
async function callBackend<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true,
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept": "application/json",
  };
  if (requireAuth) {
    const token = await getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 8000);
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...options, headers, signal: controller.signal });
  } finally {
    clearTimeout(tid);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
  return data as T;
}

// ═══════════════════════════════════════════════════════════
// LOCAL ACCOUNT HELPERS
// ═══════════════════════════════════════════════════════════
interface LocalAccount {
  id: string; name: string; email: string; phone: string;
  password: string; role: "CUSTOMER" | "MECHANIC"; createdAt: string;
}

async function loadAccounts(): Promise<LocalAccount[]> {
  try { return JSON.parse((await AsyncStorage.getItem(ACCS_KEY)) || "[]"); }
  catch { return []; }
}

async function saveAccount(acc: LocalAccount) {
  const list = await loadAccounts();
  const i = list.findIndex(a => a.email === acc.email && a.role === acc.role);
  if (i >= 0) list[i] = acc; else list.push(acc);
  await AsyncStorage.setItem(ACCS_KEY, JSON.stringify(list));
}

async function updateAccountPassword(email: string, newPassword: string) {
  const list = await loadAccounts();
  list.forEach(a => { if (a.email === email) a.password = newPassword; });
  await AsyncStorage.setItem(ACCS_KEY, JSON.stringify(list));
}

function makeToken(acc: LocalAccount): string {
  try {
    return "local_" + btoa(JSON.stringify({ id: acc.id, email: acc.email, role: acc.role }));
  } catch {
    return "local_" + acc.id;
  }
}

// ─── OTP helpers ─────────────────────────────────────────────────
async function storeOtp(key: string, code: string) {
  const map = JSON.parse((await AsyncStorage.getItem(OTPS_KEY)) || "{}");
  map[key] = { code, exp: Date.now() + 600_000 };
  await AsyncStorage.setItem(OTPS_KEY, JSON.stringify(map));
}

async function checkOtp(key: string, code: string): Promise<boolean> {
  const map = JSON.parse((await AsyncStorage.getItem(OTPS_KEY)) || "{}");
  const entry = map[key];
  if (!entry || Date.now() > entry.exp) return false;
  return entry.code === code;
}

// ═══════════════════════════════════════════════════════════
// PUBLIC API TYPES
// ═══════════════════════════════════════════════════════════
export interface ApiUser {
  id: string; name: string; email: string; phone: string; role: string;
}

// ═══════════════════════════════════════════════════════════
// SIGNUP — always instant, local-first
// ═══════════════════════════════════════════════════════════
export async function apiSignup(data: {
  name: string; email: string; phone: string;
  password: string; role: "CUSTOMER" | "MECHANIC";
}): Promise<{ token: string; user: ApiUser }> {
  checkBackend(); // non-blocking ping

  const email = data.email.toLowerCase().trim();

  // ── Try real backend if available ───────────────────────
  if (_backendOk) {
    try {
      const r = await callBackend<{ token: string; user: ApiUser }>(
        "/auth/signup", { method: "POST", body: JSON.stringify(data) }, false,
      );
      await saveToken(r.token);
      // Mirror locally so future offline login works
      await saveAccount({
        id: r.user.id, name: r.user.name,
        email: r.user.email.toLowerCase(), phone: r.user.phone,
        password: data.password, role: data.role,
        createdAt: new Date().toISOString(),
      });
      return r;
    } catch (err: any) {
      // If it's a real business error (email taken etc.) re-throw
      if (!err?.message?.includes("HTTP 5") && !err?.message?.includes("abort")) {
        throw err;
      }
      // Network / server error → fall through to local
    }
  }

  // ── Local signup ─────────────────────────────────────────
  const existing = (await loadAccounts()).find(
    a => a.email === email && a.role === data.role,
  );
  if (existing) {
    throw new Error(
      `An account already exists for ${email} as ${data.role.toLowerCase()}.\n\nPlease login instead, or use a different email.`,
    );
  }
  const acc: LocalAccount = {
    id: `${data.role.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: data.name.trim(), email, phone: data.phone.trim(),
    password: data.password, role: data.role,
    createdAt: new Date().toISOString(),
  };
  await saveAccount(acc);
  const token = makeToken(acc);
  await saveToken(token);
  return { token, user: { id: acc.id, name: acc.name, email: acc.email, phone: acc.phone, role: acc.role } };
}

// ═══════════════════════════════════════════════════════════
// LOGIN — always instant, local-first
// ═══════════════════════════════════════════════════════════
export async function apiLogin(data: {
  email: string; password: string; role: "CUSTOMER" | "MECHANIC";
}): Promise<{ token: string; user: ApiUser }> {
  checkBackend(); // non-blocking ping

  const email = data.email.toLowerCase().trim();

  // ── Try real backend if available ───────────────────────
  if (_backendOk) {
    try {
      const r = await callBackend<{ token: string; user: ApiUser }>(
        "/auth/login", { method: "POST", body: JSON.stringify(data) }, false,
      );
      await saveToken(r.token);
      return r;
    } catch (err: any) {
      if (!err?.message?.includes("HTTP 5") && !err?.message?.includes("abort")) {
        throw err;
      }
    }
  }

  // ── Local login ──────────────────────────────────────────
  const acc = (await loadAccounts()).find(
    a => a.email === email && a.role === data.role,
  );
  if (!acc) {
    throw new Error(
      `No ${data.role.toLowerCase()} account found for:\n${email}\n\nHave you signed up yet? Tap "Sign Up" to create an account.`,
    );
  }
  if (acc.password !== data.password) {
    throw new Error("Incorrect password. Please try again.");
  }
  const token = makeToken(acc);
  await saveToken(token);
  return { token, user: { id: acc.id, name: acc.name, email: acc.email, phone: acc.phone, role: acc.role } };
}

export const apiGetMe        = () => callBackend<{ user: ApiUser }>("/auth/me");
export const apiSaveFcmToken = (t: string) =>
  callBackend("/auth/fcm-token", { method: "PATCH", body: JSON.stringify({ fcmToken: t }) });

// ═══════════════════════════════════════════════════════════
// EMAIL OTP  (Forgot Password)
// ═══════════════════════════════════════════════════════════
export async function apiSendOtp(email: string): Promise<{ message: string; devOtp?: string }> {
  checkBackend();
  if (_backendOk) {
    try {
      return await callBackend<{ message: string; devOtp?: string }>(
        "/email/send-otp",
        { method: "POST", body: JSON.stringify({ email: email.toLowerCase().trim() }) }, false,
      );
    } catch { /* fall through */ }
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  await storeOtp(email.toLowerCase(), code);
  return { message: "OTP generated (offline)", devOtp: code };
}

export async function apiVerifyOtp(
  email: string, otp: string,
): Promise<{ message: string; resetToken: string; email: string }> {
  checkBackend();
  if (_backendOk) {
    try {
      return await callBackend<{ message: string; resetToken: string; email: string }>(
        "/email/verify-otp",
        { method: "POST", body: JSON.stringify({ email: email.toLowerCase().trim(), otp }) }, false,
      );
    } catch (err: any) {
      if (!err?.message?.includes("abort")) throw err;
    }
  }
  const ok = await checkOtp(email.toLowerCase(), otp);
  if (!ok) throw new Error("Incorrect or expired OTP. Please try again.");
  return { message: "Verified", resetToken: `offline_${email}_${otp}`, email };
}

export async function apiResetPassword(
  email: string, _resetToken: string, newPassword: string,
): Promise<{ message: string }> {
  checkBackend();
  if (_backendOk) {
    try {
      return await callBackend<{ message: string }>(
        "/email/reset-password",
        { method: "POST", body: JSON.stringify({ email: email.toLowerCase().trim(), resetToken: _resetToken, newPassword }) }, false,
      );
    } catch (err: any) {
      if (!err?.message?.includes("abort")) throw err;
    }
  }
  await updateAccountPassword(email.toLowerCase(), newPassword);
  return { message: "Password updated successfully." };
}

// ═══════════════════════════════════════════════════════════
// SMS OTP  (Mechanic phone verification)
// ═══════════════════════════════════════════════════════════
function formatPhone(phone: string): string {
  const c = phone.replace(/\s/g, "");
  return c.startsWith("+") ? c : "+91" + c.replace(/^0/, "");
}

export async function apiSendPhoneOtp(
  phone: string,
): Promise<{ message: string; devOtp?: string; phone?: string }> {
  checkBackend();
  const fmt = formatPhone(phone);
  if (_backendOk) {
    try {
      return await callBackend<{ message: string; devOtp?: string; phone?: string }>(
        "/sms/send-otp", { method: "POST", body: JSON.stringify({ phone: fmt }) }, false,
      );
    } catch { /* fall through */ }
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  await storeOtp(fmt, code);
  return { message: "OTP generated (offline)", devOtp: code, phone: fmt };
}

export async function apiVerifyPhoneOtp(
  phone: string, otp: string,
): Promise<{ message: string; verified: boolean }> {
  checkBackend();
  const fmt = formatPhone(phone);
  if (_backendOk) {
    try {
      return await callBackend<{ message: string; verified: boolean }>(
        "/sms/verify-otp", { method: "POST", body: JSON.stringify({ phone: fmt, otp }) }, false,
      );
    } catch (err: any) {
      if (!err?.message?.includes("abort")) throw err;
    }
  }
  // Offline: accept any 6-digit number
  if (/^\d{6}$/.test(otp)) return { message: "Verified (offline)", verified: true };
  throw new Error("Please enter a valid 6-digit code.");
}

// ═══════════════════════════════════════════════════════════
// JOBS
// ═══════════════════════════════════════════════════════════
export interface CreateJobInput {
  serviceType: string; vehicleType: string; vehicleMake?: string;
  vehicleModel?: string; address: string; city: string;
  latitude: number; longitude: number; description?: string;
  estimatedMin?: number; estimatedMax?: number;
}
export const apiCreateJob = (d: CreateJobInput) =>
  callBackend<{ job: any; mechanicsAlerted: number }>("/jobs", { method: "POST", body: JSON.stringify(d) });

// ─── Real registered mechanics within 5km (only online ones) ──────
export interface NearbyMechanic {
  id:           string;
  name:         string;
  phone:        string;
  shopName:     string;
  rating:       number;
  totalRatings: number;
  isVerified:   boolean;
  profilePhoto: string | null;
  vehicleTypes: string[];
  services:     string[];
  dist:         number;   // km from customer
  eta:          string;   // e.g. "8 min"
  latitude:     number;
  longitude:    number;
}

// Fetch only real registered mechanics who are online and within 5km.
// Returns empty array if none — no mock/fallback data.
export const apiGetNearbyMechanics = (lat: number, lng: number) =>
  callBackend<{ mechanics: NearbyMechanic[]; total: number }>(
    `/jobs/nearby-mechanics?latitude=${lat}&longitude=${lng}`
  );
export const apiGetMyJobs = () => callBackend<{ jobs: any[] }>("/jobs");
export const apiGetJob    = (id: string) => callBackend<{ job: any }>(`/jobs/${id}`);
export const apiCancelJob = (id: string) => callBackend(`/jobs/${id}/cancel`, { method: "PATCH" });

// ═══════════════════════════════════════════════════════════
// MECHANIC
// ═══════════════════════════════════════════════════════════
export const apiAcceptRequest  = (jobId: string) => callBackend(`/mechanic/requests/${jobId}/accept`, { method: "POST" });
export const apiRejectRequest  = (jobId: string) => callBackend(`/mechanic/requests/${jobId}/reject`, { method: "POST" });
export const apiStartJob       = (jobId: string) => callBackend(`/mechanic/jobs/${jobId}/start`, { method: "PATCH" });
export const apiCompleteJob    = (jobId: string, items: any[]) =>
  callBackend(`/mechanic/jobs/${jobId}/complete`, { method: "PATCH", body: JSON.stringify({ lineItems: items }) });
export const apiGetMechJobs    = () => callBackend<{ jobs: any[] }>("/mechanic/jobs");
export const apiUpdateLocation = (lat: number, lng: number, online: boolean) =>
  callBackend("/mechanic/location", { method: "PATCH", body: JSON.stringify({ latitude: lat, longitude: lng, isOnline: online }) });
export const apiToggleOnline   = (online: boolean) =>
  callBackend("/mechanic/online", { method: "PATCH", body: JSON.stringify({ isOnline: online }) });
export const apiGetMechProfile  = () => callBackend<{ profile: any; metrics: any }>("/mechanic/profile");
export const apiSaveMechProfile = (d: any) => callBackend("/mechanic/profile", { method: "PUT", body: JSON.stringify(d) });

// ═══════════════════════════════════════════════════════════
// PAYMENTS
// ═══════════════════════════════════════════════════════════
export const apiGetInvoice    = (jobId: string) => callBackend<{ invoice: any }>(`/payments/invoice/${jobId}`);
export const apiCreateOrder   = (jobId: string) =>
  callBackend<{ orderId: string; amount: number; currency: string; keyId: string; isDemoMode?: boolean }>(
    "/payments/create-order", { method: "POST", body: JSON.stringify({ jobId }) },
  );
export const apiVerifyPayment = (
  jobId: string, razorpayOrderId: string, razorpayPaymentId: string,
  razorpaySignature: string, method = "UPI",
) => callBackend("/payments/verify", {
  method: "POST",
  body: JSON.stringify({ jobId, razorpayOrderId, razorpayPaymentId, razorpaySignature, method }),
});
export const apiPayCash = (jobId: string, method = "CASH") =>
  callBackend(`/payments/invoice/${jobId}/pay`, { method: "POST", body: JSON.stringify({ method }) });

// ═══════════════════════════════════════════════════════════
// CHAT
// ═══════════════════════════════════════════════════════════
export const apiGetMessages = (jobId: string) => callBackend<{ messages: any[] }>(`/chat/${jobId}`);
export const apiSendMessage = (jobId: string, text: string) =>
  callBackend(`/chat/${jobId}`, { method: "POST", body: JSON.stringify({ text }) });

export async function apiSendChatImage(jobId: string, imageUri: string) {
  const form = new FormData();
  form.append("image", { uri: imageUri, type: "image/jpeg", name: "chat.jpg" } as any);
  const token = await getToken();
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 8000);
  const res = await fetch(`${BASE_URL}/chat/${jobId}/image`, {
    method: "POST", headers: { Authorization: `Bearer ${token ?? ""}` }, body: form, signal: controller.signal,
  }).finally(() => clearTimeout(tid));
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

// ═══════════════════════════════════════════════════════════
// MEDIA
// ═══════════════════════════════════════════════════════════
export async function apiUploadMedia(
  jobId: string, fileUri: string,
  category: "customer" | "progress" | "completion", mimeType = "image/jpeg",
) {
  const form = new FormData();
  form.append("file", { uri: fileUri, type: mimeType, name: "media.jpg" } as any);
  form.append("category", category);
  const token = await getToken();
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 8000);
  const res = await fetch(`${BASE_URL}/media/${jobId}`, {
    method: "POST", headers: { Authorization: `Bearer ${token ?? ""}` }, body: form, signal: controller.signal,
  }).finally(() => clearTimeout(tid));
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

// ═══════════════════════════════════════════════════════════
// REVIEWS + NOTIFICATIONS
// ═══════════════════════════════════════════════════════════
export const apiSubmitReview   = (jobId: string, d: { rating: number; review: string; tags?: string[] }) =>
  callBackend(`/reviews/${jobId}`, { method: "POST", body: JSON.stringify(d) });
export const apiGetMechReviews = (mechanicId: string) => callBackend<{ reviews: any[] }>(`/reviews/mechanic/${mechanicId}`);
export const apiGetNotifs      = () => callBackend<{ notifications: any[] }>("/notifications");
export const apiMarkRead       = (id: string) => callBackend(`/notifications/${id}/read`, { method: "PATCH" });
export const apiMarkAllRead    = () => callBackend("/notifications/read-all", { method: "PATCH" });
export const apiClearNotifs    = () => callBackend("/notifications", { method: "DELETE" });
