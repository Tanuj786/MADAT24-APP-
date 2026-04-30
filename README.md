# Madat24 v3.0 — Enterprise Roadside Assistance App
### Complete UI Overhaul — Dark Navy + Electric Accents

---

## 🎨 Design Changes

| Element | Before | After |
|---------|--------|-------|
| Background | #080810 | #05050F (deeper) |
| Brand Orange | #FF5C1A | #FF6B2B (brighter) |
| Accent Blue | #3B82F6 | #2DD4F7 (electric cyan) |
| Green | #10B981 | #00E5A0 (neon emerald) |
| Cards | flat dark | glowing borders + shadows |
| Buttons | basic gradient | spring animations |
| Status badges | plain text | pulsing live indicators |

---

## ✨ New Features Added

### Job Lifecycle (Critical Flow)
1. **Request Card** — countdown timer, customer photos, accept/decline animations
2. **Accepted State** — "Start Job" button, customer media preview, chat access
3. **In Progress** — progress photo upload, pulsing status indicator
4. **Complete** — invoice builder with GST, sends payment request to customer

### Customer Dashboard
- Real-time job status with pulsing live dot
- Mechanic ETA card
- Notification bell with red badge
- Quick service grid with color-coded icons
- Payment alert banner for pending invoices

### Invoice & Payment Flow
- Payment UI **only appears after job completion**
- Multiple payment methods: UPI, Card, Net Banking, Cash
- GST breakdown (18%)
- Invoice with shop info, line items, totals
- Environment-ready payment abstraction (no hardcoded keys)

### In-App Chat
- Chat between customer ↔ mechanic
- Activates **only after job acceptance**
- Media/photo sharing via camera
- Mechanic gets dedicated Chat tab

### Notifications
- Animated shake bell icon with badge
- Per-type color + emoji icons
- Pulse dot on unread items
- Glow borders on unread cards

### Animations
- Page fade+slide in on mount
- Spring press animations on all buttons
- Pulsing dots for live statuses
- Animated progress bars
- Countdown ring with color change

---

## 📁 New Files

| File | Purpose |
|------|---------|
| `stores/index.ts` | All Zustand stores (auth, customer, mechanic, notif, chat, corporate) |
| `types/index.ts` | Full TypeScript types including ChatMessage |
| `components/ui/index.tsx` | Enterprise UI library (Card, GradientBtn, Badge, PulseDot, JobTimeline, NotifBell, etc.) |
| `app/(mechanic)/chat.tsx` | Mechanic ↔ Customer chat screen |
| `app/(mechanic)/requests.tsx` | Rebuilt with animations, media preview, glow card |
| `app/(mechanic)/jobs.tsx` | Full lifecycle: accept → start → progress photos → complete → invoice |
| `app/(mechanic)/dashboard.tsx` | KPI grid, live status, performance bars |
| `app/(customer)/dashboard.tsx` | Active jobs, notification bell, stat cards |
| `app/(customer)/invoices.tsx` | Payment flow with method selection |
| `app/(customer)/history.tsx` | Full job history |
| `app/(shared)/job-details.tsx` | Timeline, mechanic card, invoice, chat |
| `app/(shared)/notifications.tsx` | Animated notification list |
| `app/index.tsx` | Enterprise landing page |

---

## 🚀 Setup (Unchanged)

```bash
npm install
npx expo start
```

Scan QR with Expo Go or run on emulator.

---

## 💳 Payment Integration

Payment is abstracted and UI-only. To connect a real gateway:

```env
PAYMENT_GATEWAY_KEY=your_razorpay_key_here
PAYMENT_GATEWAY_SECRET=your_secret_here
```

Replace the `handlePay` alert in `invoices.tsx` with actual Razorpay/Stripe SDK call.
No keys are hardcoded anywhere.
