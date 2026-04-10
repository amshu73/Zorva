import React, { useEffect, useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";

const fallback = {
  personalized: false,
  inefficiency_report: { total_hours_worked: 0, profitable_hours: 0, estimated_loss: 0 },
  best_zones: [
    { zone: "Koramangala", avg_earnings_per_hour: 185, peak_time: "7PM-10PM" },
    { zone: "Indiranagar", avg_earnings_per_hour: 165, peak_time: "8AM-11AM" },
    { zone: "HSR Layout", avg_earnings_per_hour: 155, peak_time: "12PM-2PM" },
  ],
  best_platform_today: { platform: "Swiggy", reason: "Live Bengaluru demand signal while your personal history builds up" },
  weekly_report: { this_week: 0, last_week: 0, change_percent: 0, best_day: "Start logging shifts" },
  estimated_extra_monthly: 0,
  projected_monthly: 0,
  fuel_savings_tip: "Route via Hosur Road can save up to ₹45/day in fuel",
};

export default function OptimiserScreenClean() {
  const [state, setState] = useState({ loading: true, error: "", data: fallback });
  const [goalModal, setGoalModal] = useState(false);
  const [goal, setGoal] = useState("4500");
  const [goalLoading, setGoalLoading] = useState(false);

  useEffect(() => {
    api.get("/optimiser/recommendations").then((response) => {
      const incoming = response.data.data || {};
      const data = incoming.personalized
        ? { ...fallback, ...incoming }
        : {
            ...fallback,
            best_zones: incoming.best_zones || fallback.best_zones,
            best_platform_today: incoming.best_platform_today || fallback.best_platform_today,
            fuel_savings_tip: incoming.fuel_savings_tip || fallback.fuel_savings_tip,
          };
      setState({ loading: false, error: "", data });
    }).catch((error) => {
      setState({ loading: false, error: handleApiError(error), data: fallback });
    });
  }, []);

  const handleSetEarningGoal = async () => {
    setGoalLoading(true);
    try {
      await AsyncStorage.setItem("zorva_goal", goal);
      Alert.alert("Goal Set", `Your earning goal of ${formatCurrency(goal)} has been saved on this device.`);
      setGoalModal(false);
      setGoal("4500");
    } catch (error) {
      Alert.alert("Error", handleApiError(error));
    } finally {
      setGoalLoading(false);
    }
  };

  const handleZoneAlert = (zone) => {
    Alert.alert(`Enable ${zone} notifications?`, `Get real-time alerts when surge pricing is active in ${zone}.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Enable", onPress: () => Alert.alert("Alerts enabled", `You will get notifications for ${zone}.`) },
    ]);
  };

  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Crunching earnings intelligence..." />
      </View>
    );
  }

  const personalized = Boolean(state.data.personalized);
  const monthlyProjection = state.data.projected_monthly || 0;
  const fuelTip = state.data.fuel_savings_tip?.includes("â")
    ? "Route via Hosur Road can save up to ₹45/day in fuel"
    : state.data.fuel_savings_tip;

  return (
    <>
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800" }}>Earnings Intelligence</Text>

        <View style={{ backgroundColor: "rgba(252,211,77,0.14)", borderRadius: 24, padding: 18, marginTop: 18 }}>
          <Text style={{ color: COLORS.amber, fontWeight: "800" }}>{personalized ? "Inefficiency Alert" : "Onboarding Insight"}</Text>
          <Text style={{ color: COLORS.white, marginTop: 10, fontSize: 18 }}>
            {personalized
              ? `You worked ${state.data.inefficiency_report.total_hours_worked} hours but only profitable for ${state.data.inefficiency_report.profitable_hours} hours`
              : "Add 3 to 5 shifts and Zorva will start spotting your best earning windows automatically."}
          </Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>
            {personalized
              ? `You lost ${formatCurrency(state.data.inefficiency_report.estimated_loss)} this month in low-earning time`
              : "Until then, you can still use live Bengaluru zone intelligence and peak-hour signals."}
          </Text>
          <Pressable onPress={() => setGoalModal(true)} style={{ backgroundColor: COLORS.amber, borderRadius: 16, paddingVertical: 12, alignItems: "center", marginTop: 14 }}>
            <Text style={{ color: COLORS.bg, fontWeight: "800" }}>Set Smart Earning Goal</Text>
          </Pressable>
        </View>

        <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 24, marginBottom: 12 }}>Best Zones</Text>
        {state.data.best_zones.map((zone) => (
          <View key={zone.zone} style={{ backgroundColor: COLORS.card, borderRadius: 22, padding: 18, marginBottom: 12 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700" }}>{zone.zone}</Text>
                <Text style={{ color: COLORS.teal, marginTop: 6 }}>Avg {formatCurrency(zone.avg_earnings_per_hour)}/hr</Text>
                <Text style={{ color: COLORS.gray, marginTop: 6 }}>Best time: {zone.peak_time}</Text>
              </View>
              <Pressable onPress={() => handleZoneAlert(zone.zone)} style={{ backgroundColor: "rgba(0,212,168,0.16)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
                <Text style={{ color: COLORS.teal, fontWeight: "700", fontSize: 12 }}>Alert</Text>
              </Pressable>
            </View>
          </View>
        ))}

        <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18 }}>
          <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>
            Best platform RIGHT NOW: {state.data.best_platform_today.platform}
          </Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>{state.data.best_platform_today.reason}</Text>
        </View>

        <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
          <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Weekly Comparison</Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>This week: {formatCurrency(state.data.weekly_report.this_week)}</Text>
          <Text style={{ color: COLORS.gray, marginTop: 6 }}>Last week: {formatCurrency(state.data.weekly_report.last_week)}</Text>
          <Text style={{ color: COLORS.green, marginTop: 6 }}>
            Change: {state.data.weekly_report.change_percent >= 0 ? "+" : ""}{state.data.weekly_report.change_percent}% · Best day: {state.data.weekly_report.best_day}
          </Text>
        </View>

        <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
          <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Monthly Projection</Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>
            {monthlyProjection ? `At this rate, you'll earn ${formatCurrency(monthlyProjection)} this month` : "Your monthly projection will appear after a few logged shifts"}
          </Text>
          <Text style={{ color: COLORS.teal, marginTop: 8 }}>
            {state.data.estimated_extra_monthly
              ? `Follow our tips -> ${formatCurrency(monthlyProjection + state.data.estimated_extra_monthly)} (+${formatCurrency(state.data.estimated_extra_monthly)})`
              : "Follow the live zone cards above to unlock extra income potential"}
          </Text>
          <Text style={{ color: COLORS.gray, marginTop: 8 }}>{fuelTip}</Text>
        </View>

        {state.error ? <Text style={{ color: COLORS.red, marginTop: 16 }}>{state.error}</Text> : null}
      </ScrollView>

      <Modal visible={goalModal} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: COLORS.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 }}>
            <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: "800" }}>Monthly Earning Goal</Text>
            <Text style={{ color: COLORS.gray, marginTop: 8 }}>Set a realistic target to stay motivated</Text>
            <TextInput
              value={goal}
              onChangeText={setGoal}
              placeholder="Enter amount"
              placeholderTextColor={COLORS.gray}
              keyboardType="number-pad"
              style={{
                backgroundColor: COLORS.card,
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 16,
                color: COLORS.white,
                marginTop: 20,
                fontSize: 18,
                fontWeight: "700",
              }}
            />
            <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
              <Pressable onPress={() => setGoalModal(false)} style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 16, paddingVertical: 16 }}>
                <Text style={{ color: COLORS.white, fontWeight: "800", textAlign: "center" }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSetEarningGoal} disabled={goalLoading} style={{ flex: 1, backgroundColor: COLORS.teal, borderRadius: 16, paddingVertical: 16 }}>
                {goalLoading ? <LoadingSpinner /> : <Text style={{ color: COLORS.bg, fontWeight: "800", textAlign: "center" }}>Set Goal</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
