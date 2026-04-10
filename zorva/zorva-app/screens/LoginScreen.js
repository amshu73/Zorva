import React, { useState } from "react";
import { Pressable, Text, TextInput, View, KeyboardAvoidingView, Platform } from "react-native";
import { COLORS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { handleApiError } from "../services/api";
import { hydrateWorkerSession, loginWorker, saveSession } from "../services/auth";

export default function LoginScreen({ navigation, onSignedIn }) {
  const [phone, setPhone] = useState("9876543210");
  const [password, setPassword] = useState("raju123");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  
  // Real-time validation
  const phoneValid = phone.length >= 10;
  const passwordValid = password.length >= 6;
  const formValid = phoneValid && passwordValid;

  const onLogin = async () => {
    if (!formValid || loading) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await loginWorker(phone, password);
      const sessionWorker = await hydrateWorkerSession(result.data.token, {
        worker_id: result.data.worker_id,
        name: result.data.name,
        phone,
        email: "",
        gigscore: result.data.gigscore || 0,
        platforms: [],
      });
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
    <KeyboardAvoidingView behavior={Platform.select({ ios: "padding", android: undefined })} style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: COLORS.bg, padding: 24, justifyContent: "center" }}>
        <Text style={{ color: COLORS.teal, fontSize: 34, fontWeight: "800", textAlign: "center" }}>⛨ zorva</Text>
        <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: "700", marginTop: 40 }}>Welcome back</Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>Use the demo account or sign in with your own worker profile.</Text>
        
        <View>
          <TextInput 
            value={phone} 
            onChangeText={setPhone} 
            keyboardType="phone-pad" 
            placeholder="Phone number" 
            placeholderTextColor={COLORS.gray} 
            style={[inputStyle, { 
              borderColor: phoneValid ? "rgba(0,212,168,0.4)" : COLORS.card2,
              color: COLORS.white 
            }]} 
          />
          {phoneValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 6 }}>✓ Phone valid</Text> : null}
        </View>
        
        <View style={{ marginTop: 18 }}>
          <View style={[inputStyle, { flexDirection: "row", alignItems: "center", borderColor: passwordValid ? "rgba(0,212,168,0.4)" : COLORS.card2 }]}>
            <TextInput 
              value={password} 
              onChangeText={setPassword} 
              secureTextEntry={!showPassword} 
              placeholder="Password" 
              placeholderTextColor={COLORS.gray} 
              style={{ color: COLORS.white, flex: 1 }} 
            />
            <Pressable onPress={() => setShowPassword((value) => !value)}>
              <Text style={{ color: COLORS.teal }}>{showPassword ? "Hide" : "Show"}</Text>
            </Pressable>
          </View>
          {passwordValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 6 }}>✓ Password valid</Text> : null}
        </View>
        
        {error ? <Text style={{ color: COLORS.red, marginBottom: 14, marginTop: 14 }}>{error}</Text> : null}
        {loading ? (
          <LoadingSpinner label="Signing you in..." />
        ) : (
          <Pressable 
            onPress={onLogin} 
            disabled={!formValid || loading}
            style={[buttonStyle, { opacity: formValid ? 1 : 0.5 }]}
          >
            <Text style={{ color: COLORS.bg, fontWeight: "800", fontSize: 16 }}>Login</Text>
          </Pressable>
        )}
        
        <Pressable onPress={() => navigation.navigate("Register")} style={{ marginTop: 20 }}>
          <Text style={{ color: COLORS.gray, textAlign: "center" }}>New worker? <Text style={{ color: COLORS.teal }}>Register here</Text></Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const inputStyle = {
  backgroundColor: COLORS.card,
  borderRadius: 16,
  paddingHorizontal: 16,
  paddingVertical: 16,
  color: COLORS.white,
  marginTop: 18,
  borderWidth: 1,
  borderColor: COLORS.card2,
};

const buttonStyle = {
  backgroundColor: COLORS.teal,
  borderRadius: 18,
  paddingVertical: 16,
  alignItems: "center",
  marginTop: 12,
};
