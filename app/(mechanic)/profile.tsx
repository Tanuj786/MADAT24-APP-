import React, { useState } from "react";
import { View, Text, ScrollView, Pressable, Alert, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import Icon from "~/lib/icons/Icon";
import { ProgressBar, useTheme } from "~/components/ui";
import { FONTS, SERVICES, ACCENT_OPTIONS } from "~/constants";
import { useAuthStore, useMechanicStore } from "~/stores";
import { useThemeStore } from "~/stores/themeStore";

export default function MechanicProfile() {
  const C = useTheme();
  const { user, logout } = useAuthStore();
  const { shopProfile, metrics, isOnline, toggleOnline } = useMechanicStore();
  const { mode, accent, toggleMode, setAccent } = useThemeStore();

  const handleLogout = () => Alert.alert("Sign Out", "Are you sure?", [
    { text: "Cancel", style: "cancel" },
    { text: "Sign Out", style: "destructive", onPress: () => { logout(); router.replace("/"); } },
  ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>

        {/* Header */}
        <LinearGradient colors={[C.isDark ? "#0A0A1E" : "#EEF4FF", C.bg]} style={{ alignItems: "center", paddingTop: 32, paddingBottom: 28, borderBottomWidth: 1, borderBottomColor: C.border }}>
          <LinearGradient colors={[C.primary, C.primaryDark]} style={{ width: 86, height: 86, borderRadius: 43, alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
            <Text style={{ fontSize: 40 }}>🔧</Text>
          </LinearGradient>
          <Text style={{ color: C.text1, fontFamily: FONTS.black, fontSize: 22 }}>{user?.name}</Text>
          <Text style={{ color: C.text3, fontFamily: FONTS.regular, fontSize: 13, marginTop: 3 }}>{shopProfile?.shopName}</Text>
          <Pressable onPress={toggleOnline} style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: isOnline ? C.green + "18" : C.bg1, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, marginTop: 10, borderWidth: 1.5, borderColor: isOnline ? C.green + "60" : C.border }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: isOnline ? C.green : C.text3 }} />
            <Text style={{ color: isOnline ? C.green : C.text3, fontFamily: FONTS.semibold, fontSize: 13 }}>{isOnline ? "Online" : "Offline"} — Tap to toggle</Text>
          </Pressable>
        </LinearGradient>

        {/* KPIs */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12, paddingVertical: 20, gap: 10 }}>
          {[
            { l: "Earnings", v: `₹${metrics.totalEarnings.toLocaleString("en-IN")}`, c: C.green, e: "💰" },
            { l: "Jobs Done", v: metrics.jobsCompleted, c: C.primary, e: "✅" },
            { l: "Rating",    v: metrics.averageRating.toFixed(1), c: C.yellow, e: "⭐" },
            { l: "Reviews",   v: metrics.reviewCount, c: C.orange, e: "💬" },
          ].map((s, i) => (
            <View key={i} style={{ width: "47.5%", backgroundColor: C.card, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: s.c + "20" }}>
              <Text style={{ fontSize: 22, marginBottom: 6 }}>{s.e}</Text>
              <Text style={{ color: s.c, fontFamily: FONTS.black, fontSize: 20 }}>{s.v}</Text>
              <Text style={{ color: C.text3, fontFamily: FONTS.regular, fontSize: 11, marginTop: 2 }}>{s.l}</Text>
            </View>
          ))}
        </View>

        {/* Services */}
        {shopProfile?.services && shopProfile.services.length > 0 && (
          <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
            <View style={{ backgroundColor: C.card, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: C.cardBorder }}>
              <Text style={{ color: C.text1, fontFamily: FONTS.bold, fontSize: 15, marginBottom: 14 }}>Services Offered</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {shopProfile.services.map((svcType: any) => {
                  const svc = (SERVICES as readonly any[]).find(s => s.type === svcType);
                  return svc ? (
                    <View key={svcType} style={{ backgroundColor: svc.color + "15", paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: svc.color + "30" }}>
                      <Icon name={svc.icon as any} size={12} color={svc.color} />
                      <Text style={{ color: svc.color, fontFamily: FONTS.medium, fontSize: 12 }}>{svc.label}</Text>
                    </View>
                  ) : null;
                })}
              </View>
            </View>
          </View>
        )}

        {/* Appearance */}
        <View style={{ marginHorizontal: 16, marginBottom: 16 }}>
          <View style={{ backgroundColor: C.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: C.cardBorder }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 18 }}>
              <Text style={{ fontSize: 20 }}>🎨</Text>
              <Text style={{ color: C.text1, fontFamily: FONTS.bold, fontSize: 16 }}>Appearance</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <Text style={{ fontSize: 22 }}>{mode === "dark" ? "🌙" : "☀️"}</Text>
                <View>
                  <Text style={{ color: C.text1, fontFamily: FONTS.semibold, fontSize: 14 }}>{mode === "dark" ? "Dark Mode" : "Light Mode"}</Text>
                  <Text style={{ color: C.text3, fontFamily: FONTS.regular, fontSize: 12 }}>Toggle theme</Text>
                </View>
              </View>
              <Switch value={mode === "dark"} onValueChange={toggleMode} trackColor={{ false: C.border, true: C.primary + "60" }} thumbColor={mode === "dark" ? C.primary : C.text3} />
            </View>
            <Text style={{ color: C.text2, fontFamily: FONTS.semibold, fontSize: 13, marginBottom: 12 }}>Accent Color</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {ACCENT_OPTIONS.map(opt => {
                const isActive = accent === opt.key;
                return (
                  <Pressable key={opt.key} onPress={() => setAccent(opt.key)} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: opt.hex, borderWidth: isActive ? 3 : 0, borderColor: C.text1, shadowColor: opt.hex, shadowOffset: { width: 0, height: isActive ? 4 : 0 }, shadowOpacity: isActive ? 0.5 : 0, shadowRadius: 8, elevation: isActive ? 6 : 0, alignItems: "center", justifyContent: "center" }}>
                      {isActive && <Icon name="Check" size={18} color="white" />}
                    </View>
                    <Text style={{ color: isActive ? C.text1 : C.text3, fontFamily: isActive ? FONTS.bold : FONTS.regular, fontSize: 10 }}>{opt.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Sign out */}
        <View style={{ paddingHorizontal: 16 }}>
          <Pressable onPress={handleLogout} style={{ backgroundColor: C.redDim, borderRadius: 16, padding: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderWidth: 1.5, borderColor: C.red + "40" }}>
            <Icon name="LogOut" size={20} color={C.red} />
            <Text style={{ color: C.red, fontFamily: FONTS.bold, fontSize: 15 }}>Sign Out</Text>
          </Pressable>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
