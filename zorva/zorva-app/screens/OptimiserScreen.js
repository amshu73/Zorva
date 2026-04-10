import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View, Modal, TextInput, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { api, handleApiError } from "../services/api";

const fallback = {
  inefficiency_report: { total_hours_worked: 14, profitable_hours: 8.6, estimated_loss: 4350 },
  best_zones: [
    { zone: "Koramangala", avg_earnings_per_hour: 185, peak_time: "7PM-10PM" },
    { zone: "Indiranagar", avg_earnings_per_hour: 165, peak_time: "8AM-11AM" },
    { zone: "HSR Layout", avg_earnings_per_hour: 155, peak_time: "12PM-2PM" },
  ],
  best_platform_today: { platform: "Swiggy", reason: "Weekend surge active in your area" },
  weekly_report: { this_week: 4200, last_week: 3800, change_percent: 10.5 },
  estimated_extra_monthly: 3800,
};

export default function OptimiserScreen() {
  const [state, setState] = useState({ loading: true, error: "", data: fallback });
  const [goalModal, setGoalModal] = useState(false);
  const [goal, setGoal] = useState("4500");
  const [goalLoading, setGoalLoading] = useState(false);

  useEffect(() => {
    api.get("/optimiser/recommendations").then((response) => {
      setState({ loading: false, error: "", data: response.data.data });
    }).catch((error) => {
      setState({ loading: false, error: handleApiError(error), data: fallback });
    });
  }, []);

  const handleSetEarningGoal = async () => {
    setGoalLoading(true);
    try {
      const worker = await AsyncStorage.getItem("zorva_worker");
      const workerData = worker ? JSON.parse(worker) : {};
      await api.post("/optimiser/set-goal", {
        monthly_goal: parseInt(goal),
        worker_id: workerData.worker_id,
      });
      Alert.alert("Goal Set!", `Your earning goal of ₹${goal} has been set. We'll help you reach it.`);
      setGoalModal(false);
      setGoal("4500");
    } catch (error) {
      Alert.alert("Error", handleApiError(error));
    } finally {
      setGoalLoading(false);
    }
  };

  const handleZoneAlert = (zone) => {
    Alert.alert(`Enable ${zone} Notifications?`, `Get real-time alerts when surge pricing is active in ${zone}`, [
      { text: "Cancel", style: "cancel" },
      { text: "Enable", onPress: () => Alert.alert("✓ Alerts Enabled", `You'll get notifications for ${zone}`) }
    ]);
  };

  if (state.loading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}><LoadingSpinner label="Crunching earnings intelligence..." /></View>;
  }

  return (
    <>
      <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800" }}>Earnings Intelligence</Text>
      <View style={{ backgroundColor: "rgba(252,211,77,0.14)", borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.amber, fontWeight: "800" }}>Inefficiency Alert</Text>
        <Text style={{ color: COLORS.white, marginTop: 10, fontSize: 18 }}>
          You worked {state.data.inefficiency_report.total_hours_worked} hours but only profitable for {state.data.inefficiency_report.profitable_hours} hours
        </Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>You lost ₹{state.data.inefficiency_report.estimated_loss.toLocaleString("en-IN")} this month in low-earning time</Text>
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
              <Text style={{ color: COLORS.teal, marginTop: 6 }}>Avg ₹{zone.avg_earnings_per_hour}/hr</Text>
              <Text style={{ color: COLORS.gray, marginTop: 6 }}>Best time: {zone.peak_time}</Text>
            </View>
            <Pressable onPress={() => handleZoneAlert(zone.zone)} style={{ backgroundColor: "rgba(0,212,168,0.16)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 }}>
              <Text style={{ color: COLORS.teal, fontWeight: "700", fontSize: 12 }}>🔔 Alert</Text>
            </Pressable>
          </View>
        </View>
      ))}

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18 }}>
        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Best platform RIGHT NOW: {state.data.best_platform_today.platform}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>{state.data.best_platform_today.reason}</Text>
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Weekly Comparison</Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>This week: ₹{state.data.weekly_report.this_week.toLocaleString("en-IN")}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 6 }}>Last week: ₹{state.data.weekly_report.last_week.toLocaleString("en-IN")}</Text>
        <Text style={{ color: COLORS.green, marginTop: 6 }}>Change: +{state.data.weekly_report.change_percent}% ↑</Text>
      </View>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.white, fontWeight: "700", fontSize: 18 }}>Monthly Projection</Text>
        <Text style={{ color: COLORS.gray, marginTop: 8 }}>At this rate, you&apos;ll earn ₹21,000 this month</Text>
        <Text style={{ color: COLORS.teal, marginTop: 8 }}>Follow our tips → ₹24,800 (+₹{state.data.estimated_extra_monthly.toLocaleString("en-IN")})</Text>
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
