import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { COLORS, PLATFORMS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { handleApiError } from "../services/api";
import { hydrateWorkerSession, registerWorker, saveSession } from "../services/auth";

export default function RegisterScreen({ navigation, onSignedIn }) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    platforms: ["swiggy"],
    gender: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Real-time validation
  const nameValid = form.name.trim().length >= 3;
  const phoneValid = form.phone.length >= 10;
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const passwordValid = form.password.length >= 6;
  const platformValid = form.platforms.length > 0;
  const genderValid = form.gender !== "";
  const formValid = nameValid && phoneValid && emailValid && passwordValid && platformValid && genderValid;

  const togglePlatform = (key) => {
    setForm((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(key) ? prev.platforms.filter((item) => item !== key) : [...prev.platforms, key],
    }));
  };

  const onRegister = async () => {
    if (!formValid || loading) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await registerWorker(form);
      const offlineWorker = result._offline_worker || result.data.worker;
      const fallbackWorker = offlineWorker || {
        worker_id: result.data.worker_id,
        name: result.data.name || form.name,
        phone: result.data.phone || form.phone,
        email: result.data.email || form.email,
        gigscore: result.data.gigscore || 0,
        platforms: result.data.platforms || form.platforms,
        demo_profile: result.data.demo_profile,
        offline: result.data.offline,
      };
      const sessionWorker = await hydrateWorkerSession(result.data.token, fallbackWorker);
      await saveSession(result.data.token, sessionWorker);
      await onSignedIn?.();
      return;
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 24, paddingTop: 80 }}>
      <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: "700" }}>Create your Zorva account</Text>
      
      <View style={{ marginTop: 18 }}>
        <TextInput 
          placeholder="Name" 
          placeholderTextColor={COLORS.gray} 
          value={form.name} 
          onChangeText={(value) => setForm({ ...form, name: value })} 
          style={[inputStyle, { borderColor: nameValid ? "rgba(0,212,168,0.4)" : COLORS.card2 }]} 
        />
        {nameValid && form.name.trim() ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 4 }}>✓ Name valid</Text> : null}
      </View>
      
      <View style={{ marginTop: 18 }}>
        <TextInput 
          placeholder="Phone" 
          placeholderTextColor={COLORS.gray} 
          value={form.phone} 
          onChangeText={(value) => setForm({ ...form, phone: value })} 
          style={[inputStyle, { borderColor: phoneValid ? "rgba(0,212,168,0.4)" : COLORS.card2 }]} 
          keyboardType="phone-pad" 
        />
        {phoneValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 4 }}>✓ Phone valid</Text> : null}
      </View>
      
      <View style={{ marginTop: 18 }}>
        <TextInput 
          placeholder="Email" 
          placeholderTextColor={COLORS.gray} 
          value={form.email} 
          onChangeText={(value) => setForm({ ...form, email: value })} 
          style={[inputStyle, { borderColor: emailValid ? "rgba(0,212,168,0.4)" : COLORS.card2 }]} 
          autoCapitalize="none" 
          keyboardType="email-address"
        />
        {emailValid && form.email ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 4 }}>✓ Email valid</Text> : null}
      </View>
      
      <View style={{ marginTop: 18 }}>
        <TextInput 
          placeholder="Password (min 6 chars)" 
          placeholderTextColor={COLORS.gray} 
          value={form.password} 
          onChangeText={(value) => setForm({ ...form, password: value })} 
          style={[inputStyle, { borderColor: passwordValid ? "rgba(0,212,168,0.4)" : COLORS.card2 }]} 
          secureTextEntry 
        />
        {passwordValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 4 }}>✓ Password strong</Text> : null}
      </View>
      
      <Text style={{ color: COLORS.gray, marginTop: 20, marginBottom: 8 }}>Gender</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {[
          { label: "Male", value: "male" },
          { label: "Female", value: "female" },
          { label: "Prefer not to say", value: "prefer_not_to_say" },
        ].map((option) => {
          const selected = form.gender === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setForm({ ...form, gender: option.value })}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: selected ? COLORS.teal : COLORS.card2,
                backgroundColor: selected ? "rgba(0,212,168,0.12)" : COLORS.card,
                marginRight: 10,
                marginBottom: 10,
              }}
            >
              <Text style={{ color: selected ? COLORS.teal : COLORS.white, fontWeight: selected ? "700" : "400" }}>
                {option.label}{selected ? " ✓" : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {genderValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 2, marginBottom: 6 }}>✓ Gender selected</Text> : null}

      <Text style={{ color: COLORS.gray, marginTop: 20, marginBottom: 12 }}>Platforms (select at least one)</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {Object.entries(PLATFORMS).map(([key, platform]) => {
          const selected = form.platforms.includes(key);
          return (
            <Pressable key={key} onPress={() => togglePlatform(key)} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: selected ? COLORS.teal : COLORS.card2, backgroundColor: COLORS.card, marginRight: 10, marginBottom: 10 }}>
              <Text style={{ color: selected ? COLORS.teal : COLORS.white }}>{platform.label} {selected ? "✓" : ""}</Text>
            </Pressable>
          );
        })}
      </View>
      
      {error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{error}</Text> : null}
      {loading ? (
        <LoadingSpinner label="Creating your account..." /> 
      ) : (
        <Pressable 
          onPress={onRegister} 
          disabled={!formValid || loading}
          style={[buttonStyle, { marginTop: 24, opacity: formValid ? 1 : 0.5 }]}
        >
          <Text style={{ color: COLORS.bg, fontWeight: "800" }}>Create Account</Text>
        </Pressable>
      )}
      
      <Pressable onPress={() => navigation.navigate("Login")} style={{ marginTop: 16, marginBottom: 40 }}>
        <Text style={{ color: COLORS.gray, textAlign: "center" }}>Already have an account? <Text style={{ color: COLORS.teal }}>Login</Text></Text>
      </Pressable>
    </ScrollView>
  );
}

const inputStyle = {
  backgroundColor: COLORS.card,
  borderRadius: 16,
  paddingHorizontal: 16,
  paddingVertical: 16,
  color: COLORS.white,
  marginTop: 16,
  borderWidth: 1,
  borderColor: COLORS.card2,
};

const buttonStyle = {
  backgroundColor: COLORS.teal,
  borderRadius: 18,
  paddingVertical: 16,
  alignItems: "center",
  marginTop: 24,
};
