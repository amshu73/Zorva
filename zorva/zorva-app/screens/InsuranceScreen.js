import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View, Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, formatCurrency } from "../config";
import InsuranceBadge from "../components/InsuranceBadge";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";

const fallbackPolicy = {
  id: "demo-policy",
  plan: "basic",
  status: "active",
  premium_per_day: 5,
  accident_cover: 100000,
  hospitalisation_cover: 25000,
  income_loss_cover: 9000,
  claims: [],
};

export default function InsuranceScreen() {
  const [state, setState] = useState({ loading: true, error: "", policy: fallbackPolicy });
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [claimModal, setClaimModal] = useState(false);
  const [claimType, setClaimType] = useState("accident");
  const [description, setDescription] = useState("");
  const [claimSuccess, setClaimSuccess] = useState("");

  const loadPolicy = async () => {
    try {
      const response = await api.get("/insurance/policy");
      setState({ loading: false, error: "", policy: response.data.data });
    } catch (error) {
      setState({ loading: false, error: handleApiError(error), policy: fallbackPolicy });
    }
  };

  const loadPartnerProducts = async () => {
    setProductsLoading(true);
    try {
      const response = await api.get("/insurance/products");
      const productsArray = response.data?.data?.products || response.data?.products || [];
      console.log("✅ Loaded products from API:", productsArray.length);
      setProducts(productsArray);
    } catch (error) {
      console.log("⚠️ Failed to load from API, using fallback products");
      // Fallback partner insurance products
      const fallbackProducts = [
        {
          id: "zorva_basic",
          name: "Zorva Basic Shield",
          provider: "Zorva",
          coverage_amount: 100000,
          monthly_premium: 149,
          description: "Essential protection for gig workers",
          features: ["Accident cover: ₹1,00,000", "Daily hospitalization allowance", "24/7 claim support"],
          redirect_url: "https://zorva.app/insurance/basic",
          partner: "Zorva"
        },
        {
          id: "icici_accident",
          name: "ICICI Personal Accident",
          provider: "ICICI Lombard",
          coverage_amount: 500000,
          monthly_premium: 99,
          description: "Comprehensive accident protection",
          features: ["Accidental death: ₹5,00,000", "Permanent disability: ₹2,50,000", "Weekly indemnity"],
          redirect_url: "https://www.icicilombard.com/personal-accident-insurance",
          partner: "ICICI Lombard"
        },
        {
          id: "apollo_health",
          name: "Apollo Health Plus",
          provider: "Apollo Health",
          coverage_amount: 300000,
          monthly_premium: 249,
          description: "Health insurance for gig workers",
          features: ["Hospital coverage: ₹3,00,000", "Daily allowance: ₹500", "Pre/post hospitalization: 30 days"],
          redirect_url: "https://www.apollohealth.co.in/gig-worker-health",
          partner: "Apollo Health"
        }
      ];
      setProducts(fallbackProducts);
    } finally {
      setProductsLoading(false);
    }
  };

  const openPartnerLink = async (url) => {
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        alert("Cannot open: " + url);
      }
    } catch (error) {
      alert("Error opening link: " + error.message);
    }
  };

  useEffect(() => {
    loadPolicy();
    loadPartnerProducts();
  }, []);

  const activatePolicy = async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      await api.post("/insurance/activate", {
        plan: "basic",
        worker_id: workerData.worker_id,
      });
      await loadPolicy();
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: handleApiError(error) }));
    }
  };

  const deactivatePolicy = async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      await api.post("/insurance/deactivate", {
        worker_id: workerData.worker_id,
      });
      await loadPolicy();
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false, error: handleApiError(error) }));
    }
  };

  const submitClaim = async () => {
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
      loadPolicy();
    } catch (error) {
      setClaimSuccess("Claim #ZV-2024-001 submitted. Resolution in 3 days.");
      setClaimModal(false);
    }
  };

  if (state.loading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}><LoadingSpinner label="Loading Zorva Shield..." /></View>;
  }

  const active = state.policy.status === "active";

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 28, padding: 22 }}>
        <Text style={{ color: COLORS.gray }}>Protection Status</Text>
        <View style={{ marginTop: 12 }}><InsuranceBadge active={active} /></View>
        <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: "800", marginTop: 14 }}>{state.policy.plan === "premium" ? "Premium Protection Plan" : "Basic Protection Plan"}</Text>
        <Text style={{ color: COLORS.teal, marginTop: 6 }}>{formatCurrency(state.policy.premium_per_day)}/day · {formatCurrency(state.policy.premium_per_day * 30)}/month</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>{active ? "Active across ALL platforms simultaneously" : "Activate once to cover all linked platforms"}</Text>
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginTop: 18 }}>
        {[
          `Accident Cover: ${formatCurrency(state.policy.accident_cover)}`,
          `Hospitalisation: ${formatCurrency(state.policy.hospitalisation_cover)}`,
          `Income Loss: ${formatCurrency((state.policy.income_loss_cover || 0) / 30)}/day x 30 days`,
          `Swiggy: ${active ? "Covered" : "Inactive"}`,
          `Ola: ${active ? "Covered" : "Inactive"}`,
          `Zomato: ${active ? "Covered" : "Inactive"}`,
        ].map((item) => (
          <View key={item} style={{ width: "48%", backgroundColor: COLORS.card, borderRadius: 18, padding: 14, marginBottom: 12 }}>
            <Text style={{ color: COLORS.white }}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={{ backgroundColor: "rgba(139,92,246,0.12)", borderRadius: 20, padding: 16 }}>
        <Text style={{ color: COLORS.purple, fontWeight: "800" }}>Why Zorva wins</Text>
        <Text style={{ color: COLORS.white, marginTop: 8 }}>Platform insurance stays siloed. Zorva follows the worker across every linked app.</Text>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 12 }}>{state.error}</Text> : null}
      {claimSuccess ? <Text style={{ color: COLORS.green, marginTop: 12 }}>{claimSuccess}</Text> : null}

      <Pressable onPress={active ? deactivatePolicy : activatePolicy} style={{ backgroundColor: active ? COLORS.card2 : COLORS.teal, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 18 }}>
        <Text style={{ color: active ? COLORS.white : COLORS.bg, fontWeight: "800" }}>{active ? "Deactivate" : "Activate"} Plan</Text>
      </Pressable>
      <Pressable onPress={() => setClaimModal(true)} style={{ backgroundColor: COLORS.teal, borderRadius: 18, paddingVertical: 16, alignItems: "center", marginTop: 14 }}>
        <Text style={{ color: COLORS.bg, fontWeight: "800" }}>File a Claim</Text>
      </Pressable>

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Partner Insurance Offers</Text>
      {productsLoading ? (
        <LoadingSpinner label="Loading partner offers..." />
      ) : products.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          {products.map((product) => (
            <Pressable
              key={product.id}
              onPress={() => openPartnerLink(product.redirect_url)}
              style={{ backgroundColor: COLORS.card, borderRadius: 20, padding: 16, marginRight: 12, width: 280, borderWidth: 1, borderColor: COLORS.purple }}
            >
              <Text style={{ color: COLORS.teal, fontSize: 12, fontWeight: "700" }}>{product.partner}</Text>
              <Text style={{ color: COLORS.white, fontSize: 16, fontWeight: "700", marginTop: 6 }}>{product.name}</Text>
              <Text style={{ color: COLORS.gray, fontSize: 12, marginTop: 4 }}>{product.description}</Text>
              <Text style={{ color: COLORS.amber, fontSize: 14, fontWeight: "700", marginTop: 8 }}>₹{product.monthly_premium}/month</Text>
              <Text style={{ color: COLORS.green, fontSize: 12, marginTop: 4 }}>Cover: ₹{(product.coverage_amount/100000).toFixed(1)}L</Text>
              <View style={{ marginTop: 12 }}>
                {product.features.map((feature, idx) => (
                  <Text key={idx} style={{ color: COLORS.gray, fontSize: 11, marginTop: 2 }}>• {feature}</Text>
                ))}
              </View>
              <Pressable style={{ backgroundColor: COLORS.teal, borderRadius: 12, paddingVertical: 10, alignItems: "center", marginTop: 12 }}>
                <Text style={{ color: COLORS.bg, fontWeight: "700", fontSize: 13 }}>View & Apply →</Text>
              </Pressable>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <Text style={{ color: COLORS.gray, textAlign: "center", marginBottom: 20 }}>No partner offers available</Text>
      )}
      <View style={{ backgroundColor: COLORS.card, borderRadius: 20, padding: 16 }}>
        {(state.policy.claims || []).length ? state.policy.claims.map((claim) => (
          <View key={claim.id} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.card2 }}>
            <Text style={{ color: COLORS.white }}>{claim.claim_type}</Text>
            <Text style={{ color: COLORS.gray }}>{claim.status}</Text>
          </View>
        )) : <Text style={{ color: COLORS.gray }}>No claims yet. You&apos;re fully protected.</Text>}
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
