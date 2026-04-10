import React, { useEffect, useMemo, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from "react-native";
import * as Speech from "expo-speech";
import { COLORS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { handleApiError } from "../services/api";
import { fetchAssistantLanguages, sendAssistantMessage } from "../services/support";

const fallbackLanguages = [
  { code: "en", label: "English", voice_locale: "en-IN" },
  { code: "hi", label: "Hindi", voice_locale: "hi-IN" },
  { code: "kn", label: "Kannada", voice_locale: "kn-IN" },
  { code: "ta", label: "Tamil", voice_locale: "ta-IN" },
  { code: "te", label: "Telugu", voice_locale: "te-IN" },
];

const routeMap = {
  Score: { tab: "Score" },
  Shield: { tab: "Shield" },
  Income: { tab: "Income" },
  SOS: { tab: "More", screen: "SOS" },
  Optimiser: { tab: "More", screen: "Optimiser" },
  "Legal Shield": { tab: "More", screen: "Legal Shield" },
  Profile: { tab: "More", screen: "Profile" },
  Saathi: { tab: "More", screen: "Saathi" },
  "Women Mode": { tab: "More", screen: "Women Mode" },
};

function createAssistantMessage(reply, meta = {}) {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    role: "assistant",
    text: reply,
    quickReplies: meta.quick_replies || [],
    actionCards: meta.action_cards || [],
    voiceLocale: meta.voice_locale || "en-IN",
  };
}

export default function AssistantScreen({ navigation, route }) {
  const initialMode = route.params?.mode === "women" ? "women" : "general";
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [voiceReplies, setVoiceReplies] = useState(true);
  const [mode, setMode] = useState(initialMode);
  const [languages, setLanguages] = useState(fallbackLanguages);
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [draft, setDraft] = useState(route.params?.seedMessage || "");
  const [messages, setMessages] = useState([
    createAssistantMessage("I am Saathi. Ask me about claims, safer shifts, gig score, or extra earning windows tonight."),
  ]);
  const scrollRef = useRef(null);

  useEffect(() => {
    const loadLanguages = async () => {
      try {
        const response = await fetchAssistantLanguages();
        setLanguages(response.data.languages);
      } catch {
        setLanguages(fallbackLanguages);
      } finally {
        setLoading(false);
      }
    };
    loadLanguages();
    return () => Speech.stop();
  }, []);

  useEffect(() => {
    if (route.params?.seedMessage) {
      setDraft(route.params.seedMessage);
    }
    if (route.params?.mode) {
      setMode(route.params.mode === "women" ? "women" : "general");
    }
  }, [route.params?.mode, route.params?.seedMessage]);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  }, [messages, sending]);

  const selectedLanguageMeta = useMemo(
    () => languages.find((item) => item.code === selectedLanguage) || fallbackLanguages[0],
    [languages, selectedLanguage]
  );

  const speakReply = (text, locale = selectedLanguageMeta.voice_locale) => {
    Speech.stop();
    Speech.speak(text, { language: locale, rate: 0.95, pitch: 1.0 });
  };

  const openAction = (action) => {
    const target = routeMap[action.route];
    if (!target) {
      return;
    }
    if (target.screen) {
      navigation.navigate(target.tab, { screen: target.screen });
      return;
    }
    navigation.navigate(target.tab);
  };

  const submitPrompt = async (promptText) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) {
      return;
    }
    setDraft("");
    setSending(true);
    setError("");
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: trimmed }]);
    try {
      const response = await sendAssistantMessage({
        message: trimmed,
        language: selectedLanguage,
        mode,
        conversation: messages.map((item) => ({ role: item.role, content: item.text })),
      });
      const assistantMessage = createAssistantMessage(response.data.reply, response.data);
      setMessages((prev) => [...prev, assistantMessage]);
      if (voiceReplies) {
        speakReply(assistantMessage.text, assistantMessage.voiceLocale);
      }
    } catch (requestError) {
      const fallbackMessage = createAssistantMessage(
        "I could not reach the full assistant right now, but I can still help. Ask about insurance, legal appeals, income windows, or safety planning."
      );
      setMessages((prev) => [...prev, fallbackMessage]);
      setError(handleApiError(requestError));
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Loading Saathi..." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.select({ ios: "padding", android: undefined })} style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingBottom: 28 }}>
        <View style={{ backgroundColor: COLORS.card, borderRadius: 28, padding: 20, overflow: "hidden" }}>
          <View style={{ position: "absolute", width: 150, height: 150, borderRadius: 75, right: -26, top: -34, backgroundColor: "rgba(0,212,168,0.12)" }} />
          <Text style={{ color: COLORS.teal, fontSize: 12, fontWeight: "800", letterSpacing: 1.2 }}>SAATHI AI</Text>
          <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: "800", marginTop: 12 }}>A gig-worker copilot that can answer back.</Text>
          <Text style={{ color: COLORS.gray, marginTop: 10, lineHeight: 21 }}>
            Regional language support, safety-aware responses, and spoken replies for workers on the move.
          </Text>
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 18 }}>
          {[
            { key: "general", label: "Work mode" },
            { key: "women", label: "Sakhi mode" },
          ].map((item) => {
            const active = mode === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setMode(item.key)}
                style={{
                  width: "48%",
                  backgroundColor: active ? "rgba(0,212,168,0.14)" : COLORS.card,
                  borderRadius: 16,
                  paddingVertical: 14,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: active ? "rgba(0,212,168,0.42)" : COLORS.card2,
                }}
              >
                <Text style={{ color: active ? COLORS.teal : COLORS.gray, fontWeight: "800" }}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 18 }}>
          {languages.map((item) => {
            const active = selectedLanguage === item.code;
            return (
              <Pressable
                key={item.code}
                onPress={() => setSelectedLanguage(item.code)}
                style={{
                  backgroundColor: active ? COLORS.white : COLORS.card,
                  borderRadius: 999,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  marginRight: 10,
                }}
              >
                <Text style={{ color: active ? COLORS.bg : COLORS.white, fontWeight: "700" }}>{item.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ backgroundColor: COLORS.card, borderRadius: 18, padding: 16, marginTop: 18, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ color: COLORS.white, fontWeight: "700" }}>Voice replies</Text>
            <Text style={{ color: COLORS.gray, marginTop: 6 }}>Saathi speaks in {selectedLanguageMeta.label}.</Text>
          </View>
          <Switch value={voiceReplies} onValueChange={setVoiceReplies} trackColor={{ true: COLORS.teal }} thumbColor={voiceReplies ? COLORS.white : COLORS.gray} />
        </View>

        {error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{error}</Text> : null}

        <View style={{ marginTop: 18 }}>
          {messages.map((message) => {
            const assistant = message.role === "assistant";
            return (
              <View
                key={message.id}
                style={{
                  alignSelf: assistant ? "stretch" : "flex-end",
                  backgroundColor: assistant ? COLORS.card : "rgba(0,212,168,0.16)",
                  borderRadius: 22,
                  padding: 16,
                  marginBottom: 12,
                  borderWidth: assistant ? 0 : 1,
                  borderColor: "rgba(0,212,168,0.22)",
                }}
              >
                <Text style={{ color: assistant ? COLORS.gray : COLORS.teal, fontSize: 11, fontWeight: "800", letterSpacing: 1.1 }}>
                  {assistant ? "SAATHI" : "YOU"}
                </Text>
                <Text style={{ color: COLORS.white, marginTop: 10, lineHeight: 22 }}>{message.text}</Text>

                {assistant ? (
                  <View style={{ marginTop: 14 }}>
                    <Pressable onPress={() => speakReply(message.text, message.voiceLocale)} style={{ alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: COLORS.card2 }}>
                      <Text style={{ color: COLORS.white, fontWeight: "700" }}>Play voice</Text>
                    </Pressable>
                    {message.quickReplies?.length ? (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }}>
                        {message.quickReplies.map((item) => (
                          <Pressable key={item} onPress={() => submitPrompt(item)} style={{ backgroundColor: COLORS.card2, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9, marginRight: 8 }}>
                            <Text style={{ color: COLORS.white, fontSize: 12 }}>{item}</Text>
                          </Pressable>
                        ))}
                      </ScrollView>
                    ) : null}
                    {message.actionCards?.length ? (
                      <View style={{ marginTop: 12 }}>
                        {message.actionCards.map((action) => (
                          <Pressable
                            key={`${message.id}-${action.label}`}
                            onPress={() => openAction(action)}
                            style={{ backgroundColor: "rgba(139,92,246,0.14)", borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, marginBottom: 8 }}
                          >
                            <Text style={{ color: COLORS.white, fontWeight: "700" }}>{action.label}</Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        {sending ? <LoadingSpinner label="Saathi is thinking..." /> : null}
      </ScrollView>

      <View style={{ borderTopWidth: 1, borderTopColor: COLORS.card2, backgroundColor: COLORS.bg, padding: 16 }}>
        <View style={{ backgroundColor: COLORS.card, borderRadius: 24, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 }}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={mode === "women" ? "Ask for a safer route or late-shift plan..." : "Ask about income, claims, or rights..."}
            placeholderTextColor={COLORS.gray}
            multiline
            style={{ color: COLORS.white, minHeight: 48 }}
          />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
            <Text style={{ color: COLORS.teal, fontSize: 11, fontWeight: "700" }}>💬 Use keyboard mic 🎤 to speak</Text>
            <Pressable onPress={() => submitPrompt(draft)} disabled={!draft.trim()} style={{ backgroundColor: draft.trim() ? COLORS.teal : COLORS.card2, borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12 }}>
              <Text style={{ color: COLORS.bg, fontWeight: "800" }}>Send</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
