import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";
import { logoutWorker } from "../services/auth";

function normalizeProfile(profile = {}) {
  return {
    name: profile.name || "Worker",
    phone: profile.phone || "Phone not added yet",
    email: profile.email || "Email not added yet",
    gigscore: profile.gigscore || 0,
    platforms: Array.isArray(profile.platforms) ? profile.platforms : [],
    active_insurance: Boolean(profile.active_insurance),
  };
}

export default function ProfileScreenClean({ onSignedOut }) {
  const [state, setState] = useState({ loading: true, error: "", profile: normalizeProfile() });

  useEffect(() => {
    const load = async () => {
      const sessionRaw = await AsyncStorage.getItem("zorva_worker");
      const session = sessionRaw ? JSON.parse(sessionRaw) : {};
      try {
        const response = await api.get("/worker/profile");
        setState({ loading: false, error: "", profile: normalizeProfile({ ...session, ...response.data.data }) });
      } catch (error) {
        setState({ loading: false, error: handleApiError(error), profile: normalizeProfile(session) });
      }
    };

    load();
  }, []);

  const signOut = async () => {
    await logoutWorker();
    await onSignedOut?.();
  };

  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Loading profile..." />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 28, padding: 22 }}>
        <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: "800" }}>{state.profile.name}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>{state.profile.phone}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 4 }}>{state.profile.email}</Text>
        <Text style={{ color: COLORS.teal, marginTop: 12 }}>GigScore: {state.profile.gigscore}</Text>
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Platforms</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>
          {state.profile.platforms.length ? state.profile.platforms.join(", ") : "No platforms linked yet"}
        </Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>
          Insurance: {state.profile.active_insurance ? "Active" : "Inactive"}
        </Text>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{state.error}</Text> : null}

      <Pressable onPress={signOut} style={{ backgroundColor: COLORS.red, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 24 }}>
        <Text style={{ color: COLORS.white, fontWeight: "800" }}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}
