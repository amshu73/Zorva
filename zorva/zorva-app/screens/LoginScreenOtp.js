import React, { useState, useEffect } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { COLORS, GOOGLE_AUTH_CONFIG, isGoogleAuthConfigured } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { handleApiError } from "../services/api";
import { googleSignInWithIdToken, hydrateWorkerSession, loginWorker, saveSession, verifyLoginOtp } from "../services/auth";

// Configure web browser for OAuth
if (Platform.OS === "web") {
  WebBrowser.maybeCompleteAuthSession();
}

export default function LoginScreenOtp({ navigation, onSignedIn }) {
  const [phone, setPhone] = useState("9876543210");
  const [password, setPassword] = useState("raju123");
  const [otpCode, setOtpCode] = useState("");
  const [requestState, setRequestState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [googleAuthEnabled, setGoogleAuthEnabled] = useState(false);

  // Set up Google Auth Request
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: GOOGLE_AUTH_CONFIG.webClientId,
    androidClientId: GOOGLE_AUTH_CONFIG.androidClientId || undefined,
    iosClientId: GOOGLE_AUTH_CONFIG.iosClientId || undefined,
    scopes: GOOGLE_AUTH_CONFIG.scopes,
  });

  // Monitor Google Auth Response
  useEffect(() => {
    if (response?.type === "success") {
      handleGoogleAuthSuccess(response.params.id_token);
    } else if (response?.type === "error") {
      setError("Google sign-in was cancelled or failed.");
      setGoogleLoading(false);
    }
  }, [response]);

  // DISABLED: Google Auth causing authorization errors - use OTP only
  useEffect(() => {
    setGoogleAuthEnabled(false);
  }, []);

  const handleGoogleAuthSuccess = async (idToken) => {
    setGoogleLoading(true);
    setError("");
    try {
      const result = await googleSignInWithIdToken(idToken);
      const fallbackWorker = {
        worker_id: result.data.worker_id,
        name: result.data.name,
        phone: result.data.phone || "",
        email: result.data.email || "",
        gigscore: result.data.gigscore || 0,
        platforms: result.data.platforms || [],
        demo_profile: result.data.demo_profile,
      };
      
      const sessionWorker = await hydrateWorkerSession(result.data.token, fallbackWorker);
      await saveSession(result.data.token, sessionWorker);
      await onSignedIn?.();
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!googleAuthEnabled) {
      setError("Google authentication is not configured for this app.");
      return;
    }
    setGoogleLoading(true);
    setError("");
    try {
      const result = await promptAsync();
      if (result?.type !== "success") {
        setGoogleLoading(false);
      }
    } catch (err) {
      setError("Failed to initiate Google sign-in");
      setGoogleLoading(false);
    }
  };

  const phoneValid = phone.replace(/\D/g, "").length >= 10;
  const passwordValid = password.length >= 6;
  const otpValid = otpCode.trim().length >= 4;
  const requestingOtp = !requestState;
  const formValid = requestingOtp ? phoneValid && passwordValid : otpValid;

  const requestOtp = async () => {
    if (!phoneValid || !passwordValid || loading) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await loginWorker(phone, password);
      setRequestState(result.data);
      setOtpCode("");
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const submitOtp = async () => {
    if (!requestState?.request_id || !otpValid || loading) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await verifyLoginOtp(requestState.request_id, otpCode.trim());
      const fallbackWorker = {
        worker_id: result.data.worker_id,
        name: result.data.name,
        phone: result.data.phone || phone,
        email: result.data.email || "",
        gigscore: result.data.gigscore || 0,
        platforms: result.data.platforms || [],
        demo_profile: result.data.demo_profile,
        offline: result.data.offline,
      };
      const sessionWorker = await hydrateWorkerSession(result.data.token, fallbackWorker);
      await saveSession(result.data.token, sessionWorker);
      await onSignedIn?.();
    } catch (err) {
      setError(handleApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const resetOtpStep = () => {
    setRequestState(null);
    setOtpCode("");
    setError("");
  };

  return (
    <KeyboardAvoidingView behavior={Platform.select({ ios: "padding", android: undefined })} style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: COLORS.bg, padding: 24, justifyContent: "center" }}>
        <Text style={{ color: COLORS.teal, fontSize: 34, fontWeight: "800", textAlign: "center" }}>zorva</Text>
        <Text style={{ color: COLORS.gray, fontSize: 13, textAlign: "center", marginTop: 4 }}>Your work. Your worth.</Text>

        {googleAuthEnabled && !googleLoading && (
          <>
            <Pressable
              onPress={handleGoogleSignIn}
              disabled={loading || googleLoading}
              style={[
                buttonStyle,
                {
                  marginTop: 32,
                  backgroundColor: COLORS.white,
                  borderWidth: 1,
                  borderColor: COLORS.gray,
                  flexDirection: "row",
                  justifyContent: "center",
                  alignItems: "center",
                },
              ]}
            >
              <Text style={{ color: COLORS.bg, fontWeight: "700", fontSize: 16 }}>
                Continue with Google
              </Text>
            </Pressable>

            <View style={{ flexDirection: "row", alignItems: "center", marginVertical: 20 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.card2 }} />
              <Text style={{ color: COLORS.gray, marginHorizontal: 12, fontSize: 13 }}>or</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: COLORS.card2 }} />
            </View>
          </>
        )}

        {googleLoading && <LoadingSpinner label="Signing in with Google..." />}

        <Text style={{ color: COLORS.teal, fontSize: 28, fontWeight: "700", marginTop: 8 }}>
          {requestingOtp ? "Welcome back" : "Verify your OTP"}
        </Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>
          {requestingOtp
            ? "Enter your phone and password. Zorva will send an OTP to your email if available, otherwise to your phone."
            : `We sent a one-time code to your ${requestState.delivery_channel} at ${requestState.destination_masked}.`}
        </Text>

        {requestingOtp ? (
          <>
            <View>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="Phone number"
                placeholderTextColor={COLORS.gray}
                style={[
                  inputStyle,
                  {
                    borderColor: phoneValid ? "rgba(0,212,168,0.4)" : COLORS.card2,
                    color: COLORS.white,
                  },
                ]}
              />
              {phoneValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 6 }}>Phone valid</Text> : null}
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
              {passwordValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 6 }}>Password valid</Text> : null}
            </View>
          </>
        ) : (
          <>
            <View>
              <TextInput
                value={otpCode}
                onChangeText={setOtpCode}
                keyboardType="number-pad"
                placeholder="Enter OTP"
                placeholderTextColor={COLORS.gray}
                style={[
                  inputStyle,
                  {
                    borderColor: otpValid ? "rgba(0,212,168,0.4)" : COLORS.card2,
                    color: COLORS.white,
                  },
                ]}
              />
              {otpValid ? <Text style={{ color: COLORS.teal, fontSize: 12, marginTop: 6 }}>OTP ready</Text> : null}
            </View>

            {requestState?.debug_otp ? (
              <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginTop: 14 }}>
                <Text style={{ color: COLORS.amber, fontWeight: "700" }}>Demo OTP</Text>
                <Text style={{ color: COLORS.white, marginTop: 6 }}>{requestState.debug_otp}</Text>
                <Text style={{ color: COLORS.gray, marginTop: 6 }}>This appears because the delivery service is running in demo fallback mode.</Text>
              </View>
            ) : null}
          </>
        )}

        {error ? <Text style={{ color: COLORS.red, marginBottom: 14, marginTop: 14 }}>{error}</Text> : null}
        {loading ? (
          <LoadingSpinner label={requestingOtp ? "Sending OTP..." : "Verifying OTP..."} />
        ) : (
          <Pressable
            onPress={requestingOtp ? requestOtp : submitOtp}
            disabled={!formValid || loading}
            style={[buttonStyle, { opacity: formValid ? 1 : 0.5 }]}
          >
            <Text style={{ color: COLORS.bg, fontWeight: "800", fontSize: 16 }}>
              {requestingOtp ? "Send OTP" : "Verify and Login"}
            </Text>
          </Pressable>
        )}

        {requestingOtp ? (
          <Pressable onPress={() => navigation.navigate("Register")} style={{ marginTop: 20 }}>
            <Text style={{ color: COLORS.gray, textAlign: "center" }}>
              New worker? <Text style={{ color: COLORS.teal }}>Register here</Text>
            </Text>
          </Pressable>
        ) : (
          <View style={{ marginTop: 18 }}>
            <Pressable onPress={resetOtpStep}>
              <Text style={{ color: COLORS.gray, textAlign: "center" }}>Use a different phone number</Text>
            </Pressable>
            <Pressable onPress={requestOtp} style={{ marginTop: 12 }}>
              <Text style={{ color: COLORS.teal, textAlign: "center" }}>Resend OTP</Text>
            </Pressable>
          </View>
        )}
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
