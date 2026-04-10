import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";

export default function CollectiveScreen() {
  const [state, setState] = useState({ loading: true, error: "", issues: [] });
  const [form, setForm] = useState({ platform: "swiggy", issue_type: "fuel-costs", description: "" });

  const loadIssues = async () => {
    try {
      const response = await api.get("/collective/issues");
      setState({ loading: false, error: "", issues: response.data.data.items });
    } catch (error) {
      setState({ loading: false, error: handleApiError(error), issues: [] });
    }
  };

  useEffect(() => {
    loadIssues();
  }, []);

  const createIssue = async () => {
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      await api.post("/collective/issues", {
        ...form,
        description: form.description || "Need fairer incentives and transparent deductions.",
        worker_id: workerData.worker_id,
      });
      setForm({ ...form, description: "" });
      loadIssues();
    } catch (error) {
      setState((prev) => ({ ...prev, error: handleApiError(error) }));
    }
  };

  const signIssue = async (id) => {
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      await api.post(`/collective/sign/${id}`, { worker_id: workerData.worker_id });
      loadIssues();
    } catch (error) {
      setState((prev) => ({ ...prev, error: handleApiError(error) }));
    }
  };

  if (state.loading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}><LoadingSpinner label="Loading collective actions..." /></View>;
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: "800" }}>Collective Bargaining</Text>
      <Text style={{ color: COLORS.gray, marginTop: 8 }}>Raise platform-wide issues together and build leverage digitally.</Text>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Start a Petition</Text>
        <TextInput value={form.platform} onChangeText={(value) => setForm({ ...form, platform: value })} style={inputStyle} placeholder="Platform" placeholderTextColor={COLORS.gray} />
        <TextInput value={form.issue_type} onChangeText={(value) => setForm({ ...form, issue_type: value })} style={inputStyle} placeholder="Issue type" placeholderTextColor={COLORS.gray} />
        <TextInput value={form.description} onChangeText={(value) => setForm({ ...form, description: value })} style={[inputStyle, { height: 100, textAlignVertical: "top" }]} multiline placeholder="Describe the issue" placeholderTextColor={COLORS.gray} />
        <Pressable onPress={createIssue} style={{ backgroundColor: COLORS.purple, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 14 }}>
          <Text style={{ color: COLORS.white, fontWeight: "800" }}>Create Issue</Text>
        </Pressable>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{state.error}</Text> : null}

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Active Issues</Text>
      {state.issues.map((issue) => (
        <View key={issue.id} style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginBottom: 12 }}>
          <Text style={{ color: COLORS.white, fontWeight: "700" }}>{issue.issue_type}</Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>{issue.description}</Text>
          <Text style={{ color: COLORS.teal, marginTop: 8 }}>{issue.reporter_count} signatures</Text>
          <Pressable onPress={() => signIssue(issue.id)} style={{ backgroundColor: COLORS.card2, borderRadius: 14, paddingVertical: 12, alignItems: "center", marginTop: 14 }}>
            <Text style={{ color: COLORS.white }}>Sign Petition</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const inputStyle = {
  backgroundColor: COLORS.card2,
  borderRadius: 16,
  paddingHorizontal: 14,
  paddingVertical: 14,
  color: COLORS.white,
  marginTop: 12,
};
