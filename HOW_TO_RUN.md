# Madat24 — Complete Setup & Run Guide

## 🎨 What Was Changed (Restyle)
The app is now restyled to match the MechaniQ landing page aesthetic:
- **Background**: `#0A0A0A` (near-black, same as landing page)
- **Accent Color**: Orange `#F97316` (matches MechaniQ CTA buttons)
- **Cards**: `#141414` with `#2A2A2A` borders  
- **Text**: Pure white `#FFFFFF` primary, `#AAAAAA` secondary
- **Splash screen**: Updated with orange glow + RAPID RESPONSE tagline
- **Landing page**: Now matches "VEHICLE DOWN? RESCUE DEPLOYED." style
- **All app screens**: Inherit from theme system (dark + orange by default)
- **Fonts**: Outfit Black (headings) + DM Sans (body) — same as landing page

---

## 📋 Prerequisites

Install these before starting:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18 or higher | https://nodejs.org |
| npm | 9 or higher (comes with Node) | — |
| Expo Go app | Latest | iOS App Store / Google Play |

> **Note:** Phone and PC must be on the **same WiFi network** to connect the app to the backend.

---

## 🖥️ BACKEND SETUP

### Step 1 — Install dependencies
```bash
cd madat24-backend-V3
npm install
```

### Step 2 — Setup database
```bash
npx prisma generate
npx prisma db push
```
> The database is already configured (Neon PostgreSQL in `.env`). This just sets up the schema.

### Step 3 — Start the backend
```bash
npm run dev
```
You should see:
```
🚀 Madat24 Backend running on port 4000
✅ Database connected
```

### Step 4 — Test it works
Open a browser and go to: `http://localhost:4000/health`  
You should see: `{"status":"✅ running",...}`

---

## 📱 APP SETUP

### Step 1 — Find your PC's IP address

**Windows:**
```
ipconfig
```
Look for: `IPv4 Address . . . : 192.168.x.x`

**Mac/Linux:**
```
ifconfig | grep "inet "
```
Look for something like `192.168.x.x` (not 127.0.0.1)

### Step 2 — Update the backend URL in the app

Open `lib/api.ts` and change line 18:
```typescript
// CHANGE THIS to your actual IP:
export const BASE_URL = "http://YOUR_PC_IP:4000/api";

// Example:
export const BASE_URL = "http://192.168.1.25:4000/api";
```

### Step 3 — Install dependencies
```bash
cd madat24-v13
npm install --legacy-peer-deps
```
> `--legacy-peer-deps` is required because of React 19 peer dependency conflicts.

### Step 4 — Start Expo
```bash
npx expo start
```

### Step 5 — Open on your phone
1. Install **Expo Go** from App Store or Play Store
2. **iOS**: Scan the QR code in terminal with your Camera app
3. **Android**: Scan the QR code with the Expo Go app directly

---

## 🔧 TROUBLESHOOTING

### App shows "Cannot connect to server"
- Make sure backend is running (`npm run dev` in backend folder)
- Check your IP is correct in `lib/api.ts`
- Make sure phone and PC are on the SAME WiFi (not mobile data)
- Try: open phone browser → `http://YOUR_IP:4000/health` — should load

### App stuck on loading / white screen
- Stop Expo (`Ctrl+C`) and run: `npx expo start --clear`
- Make sure `node_modules` is installed

### "Module not found" or `~` alias errors
- Make sure `babel.config.js` exists in the app root (it does in this zip)
- Run: `npx expo start --clear`

### Font errors
- Fonts load automatically via `@expo-google-fonts`. If they fail, run `npm install` again.

### Metro bundler port conflict
```bash
npx expo start --port 8082
```

---

## 📁 Project Structure

```
madat24-v13/          ← React Native app (Expo)
├── app/
│   ├── index.tsx            ← Landing page (restyled)
│   ├── _layout.tsx          ← Root layout + splash (restyled)
│   ├── (auth)/              ← Login & signup screens
│   ├── (customer)/          ← Customer dashboard, request, history
│   └── (mechanic)/          ← Mechanic dashboard, jobs, profile
├── components/
│   ├── ui/index.tsx         ← Shared UI components
│   └── shared/              ← AuthScreens, TrackingMap, etc.
├── constants/index.ts        ← Theme system (now defaults to orange)
├── stores/                  ← Zustand state (auth, theme, jobs)
├── lib/api.ts               ← API calls — UPDATE IP HERE
├── babel.config.js          ← Module resolver for ~ alias (added)
└── package.json

madat24-backend-V3/   ← Node.js / Express backend
├── src/
│   ├── index.ts             ← Server entry
│   ├── routes/              ← auth, jobs, mechanic, payments, etc.
│   ├── middleware/          ← JWT auth
│   └── config/              ← Firebase, Cloudinary, Prisma
├── prisma/
│   └── schema.prisma        ← Database schema
└── .env                     ← Config (DB, keys) — already filled
```

---

## 🔑 Key Config Files

### Backend `.env` (already configured)
- **Database**: Neon PostgreSQL (cloud, no local install needed)
- **Razorpay**: Test mode keys included
- **Cloudinary**: Image uploads configured
- **Firebase**: Push notifications configured
- ⚠️ Update `SMTP_USER` and `SMTP_PASS` with your Gmail for email features
- ⚠️ Update `TWILIO_ACCOUNT_SID` and `TWILIO_PHONE` for SMS features

### App `lib/api.ts`
- Only thing you need to change: `BASE_URL` with your PC's IP

---

## 🎨 Theme Customization

The app theme is in `constants/index.ts` and `stores/themeStore.ts`.

To change the accent color, edit `stores/themeStore.ts`:
```typescript
accent: "orange",  // Options: "orange" | "teal" | "indigo" | "rose" | "amber"
```

Users can also change the theme inside the app from their profile settings.
