import React, { useEffect, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, PLATFORMS, formatCurrency } from "../config";
import InsuranceBadge from "../components/InsuranceBadge";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";

const fallbackPolicy = {
  id: "",
  plan: "basic",
  status: "inactive",
  premium_per_day: 5,
  accident_cover: 100000,
  hospitalisation_cover: 25000,
  income_loss_cover: 9000,
  claims: [],
};

export default function InsuranceScreenClean() {
  const [state, setState] = useState({ loading: true, error: "", policy: fallbackPolicy, platforms: [] });
  const [claimModal, setClaimModal] = useState(false);
  const [claimType, setClaimType] = useState("accident");
  const [description, setDescription] = useState("");
  const [claimSuccess, setClaimSuccess] = useState("");

  const loadPolicy = async () => {
    const workerRaw = await AsyncStorage.getItem("zorva_worker");
    const worker = workerRaw ? JSON.parse(workerRaw) : {};
    try {
      const response = await api.get("/insurance/policy");
      setState({
        loading: false,
        error: "",
        policy: { ...fallbackPolicy, ...response.data.data },
        platforms: worker.platforms || [],
      });
    } catch (error) {
      setState({
        loading: false,
        error: error.response?.status === 404 ? "" : handleApiError(error),
        policy: fallbackPolicy,
        platforms: worker.platforms || [],
      });
    }
  };

  useEffect(() => {
    loadPolicy();
  }, []);

  const activatePolicy = async () => {
    setState((prev) => ({ ...prev, loading: true }));
    setClaimSuccess("");
    try {
      await api.post("/insurance/activate", { plan: "basic" });
      await loadPolicy();
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: handleApiError(error) }));
    }
  };

  const deactivatePolicy = async () => {
    setState((prev) => ({ ...prev, loading: true }));
    setClaimSuccess("");
    try {
      await api.post("/insurance/deactivate", {});
      await loadPolicy();
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: handleApiError(error) }));
    }
  };

  const submitClaim = async () => {
    if (!active) {
      Alert.alert("Activate protection first", "You need an active Zorva Shield plan before filing a claim.");
      return;
    }

    try {
      const response = await api.post("/insurance/claim/initiate", {
        claim_type: claimType,
        description,
        incident_date: new Date().toISOString().split("T")[0],
        amount_claimed: 12000,
      });
      setClaimSuccess(`Claim #${response.data.data.claim_id.slice(0, 8).toUpperCase()} submitted. Resolution in 3 days.`);
      setClaimModal(false);
      setDescription("");
      await loadPolicy();
    } catch (error) {
      setClaimSuccess("");
      setState((prev) => ({ ...prev, error: handleApiError(error) }));
    }
  };

  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Loading Zorva Shield..." />
      </View>
    );
  }

  const active = state.policy.status === "active";
  const platformKeys = state.platforms.length ? state.platforms.slice(0, 3) : ["swiggy", "ola", "zomato"];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 28, padding: 22 }}>
        <Text style={{ color: COLORS.gray }}>Protection Status</Text>
        <View style={{ marginTop: 12 }}>
          <InsuranceBadge active={active} />
        </View>
        <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: "800", marginTop: 14 }}>
          {state.policy.plan === "premium" ? "Premium Protection Plan" : "Basic Protection Plan"}
        </Text>
        <Text style={{ color: COLORS.teal, marginTop: 6 }}>
          {formatCurrency(state.policy.premium_per_day)}/day · {formatCurrency(state.policy.premium_per_day * 30)}/month
        </Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>
          {active ? "Active across ALL linked platforms simultaneously" : "Activate once to cover all linked platforms"}
        </Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: 18 }}>
        {[
          `Accident Cover: ${formatCurrency(state.policy.accident_cover)}`,
          `Hospitalisation: ${formatCurrency(state.policy.hospitalisation_cover)}`,
          `Income Loss: ${formatCurrency((state.policy.income_loss_cover || 0) / 30)}/day x 30 days`,
          ...platformKeys.map((key) => `${PLATFORMS[key]?.label || key}: ${active ? "Covered" : "Inactive"}`),
        ].map((item) => (
          <View key={item} style={{ width: "48%", backgroundColor: COLORS.card, borderRadius: 18, padding: 14, marginBottom: 12 }}>
            <Text style={{ color: COLORS.white }}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={{ backgroundColor: "rgba(139,92,246,0.12)", borderRadius: 20, padding: 16 }}>
        <Text style={{ color: COLORS.purple, fontWeight: "800" }}>Why Zorva wins</Text>
        <Text style={{ color: COLORS.white, marginTop: 8 }}>
          Platform insurance stays siloed. Zorva follows the worker across every linked app.
        </Text>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 12 }}>{state.error}</Text> : null}
      {claimSuccess ? <Text style={{ color: COLORS.green, marginTop: 12 }}>{claimSuccess}</Text> : null}

      <Pressable onPress={active ? deactivatePolicy : activatePolicy} style={{ backgroundColor: active ? COLORS.card2 : COLORS.teal, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 18 }}>
        <Text style={{ color: active ? COLORS.white : COLORS.bg, fontWeight: "800" }}>{active ? "Deactivate" : "Activate"} Plan</Text>
      </Pressable>
      <Pressable
        onPress={() => active ? setClaimModal(true) : Alert.alert("Activate protection first", "Turn on Zorva Shield before filing a claim.")}
        style={{ backgroundColor: active ? COLORS.teal : COLORS.card2, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 14 }}
      >
        <Text style={{ color: active ? COLORS.bg : COLORS.gray, fontWeight: "800" }}>{active ? "File a Claim" : "Activate to File Claims"}</Text>
      </Pressable>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Claim History</Text>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 20, padding: 16 }}>
        {(state.policy.claims || []).length ? (
          state.policy.claims.map((claim) => (
            <View key={claim.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.card2 }}>
              <Text style={{ color: COLORS.white }}>{claim.claim_type}</Text>
              <Text style={{ color: COLORS.gray }}>{claim.status}</Text>
            </View>
          ))
        ) : (
          <Text style={{ color: COLORS.gray }}>
            {active ? "No claims yet. You're fully protected." : "No claims yet. Activate your plan to get cross-platform coverage."}
          </Text>
        )}
      </View>

      <Modal visible={claimModal} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: "rgba(10,10,26,0.8)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: COLORS.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20 }}>
            <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "800" }}>File a Claim</Text>
            <Text style={{ color: COLORS.gray, marginTop: 6 }}>3-minute claim process</Text>
            <TextInput value={claimType} onChangeText={setClaimType} style={inputStyle} placeholder="Claim type" placeholderTextColor={COLORS.gray} />
            <TextInput value={description} onChangeText={setDescription} style={[inputStyle, { height: 110, textAlignVertical: "top" }]} multiline placeholder="Describe the incident" placeholderTextColor={COLORS.gray} />
            <Pressable onPress={submitClaim} style={{ backgroundColor: COLORS.teal, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 14 }}>
              <Text style={{ color: COLORS.bg, fontWeight: "800" }}>Submit Claim</Text>
            </Pressable>
            <Pressable onPress={() => setClaimModal(false)} style={{ paddingVertical: 14 }}>
              <Text style={{ color: COLORS.gray, textAlign: "center" }}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const inputStyle = {
  backgroundColor: COLORS.card2,
  borderRadius: 16,
  paddingHorizontal: 14,
  paddingVertical: 14,
  color: COLORS.white,
  marginTop: 14,
};
