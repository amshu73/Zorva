import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";

export default function FamilyScreen() {
  const [state, setState] = useState({ loading: true, error: "", nominees: [] });
  const [form, setForm] = useState({ name: "", relationship: "", phone: "", aadhar_last4: "" });

  const loadNominees = async () => {
    try {
      const response = await api.get("/family/nominees");
      setState({ loading: false, error: "", nominees: response.data.data.items });
    } catch (error) {
      setState({ loading: false, error: handleApiError(error), nominees: [] });
    }
  };

  useEffect(() => {
    loadNominees();
  }, []);

  const addNominee = async () => {
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      await api.post("/family/nominees", {
        ...form,
        worker_id: workerData.worker_id,
      });
      setForm({ name: "", relationship: "", phone: "", aadhar_last4: "" });
      loadNominees();
    } catch (error) {
      setState((prev) => ({ ...prev, error: handleApiError(error) }));
    }
  };

  if (state.loading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}><LoadingSpinner label="Loading family protection..." /></View>;
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ color: COLORS.white, fontSize: 28, fontWeight: "800" }}>Family Safety Net</Text>
      <Text style={{ color: COLORS.gray, marginTop: 8 }}>Protect the people who depend on your income.</Text>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Add Nominee</Text>
        {["name", "relationship", "phone", "aadhar_last4"].map((field) => (
          <TextInput key={field} value={form[field]} onChangeText={(value) => setForm({ ...form, [field]: value })} style={inputStyle} placeholder={field.replace("_", " ")} placeholderTextColor={COLORS.gray} />
        ))}
        <Pressable onPress={addNominee} style={{ backgroundColor: COLORS.teal, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 14 }}>
          <Text style={{ color: COLORS.bg, fontWeight: "800" }}>Save Nominee</Text>
        </Pressable>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{state.error}</Text> : null}

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Registered Nominees</Text>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 16 }}>
        {state.nominees.length ? state.nominees.map((item) => (
          <View key={item.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.card2 }}>
            <Text style={{ color: COLORS.white }}>{item.name}</Text>
            <Text style={{ color: COLORS.gray, marginTop: 4 }}>{item.relationship} · {item.phone}</Text>
          </View>
        )) : <Text style={{ color: COLORS.gray }}>No nominees added yet.</Text>}
      </View>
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
