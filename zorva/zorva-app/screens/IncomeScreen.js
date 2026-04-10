import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { COLORS, PLATFORMS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchIncomeHistory, fetchIncomeSummary } from "../services/income";
import { handleApiError } from "../services/api";

export default function IncomeScreen() {
  const [state, setState] = useState({ loading: true, error: "", summary: null, history: [] });

  useEffect(() => {
    const load = async () => {
      try {
        const [summary, history] = await Promise.all([fetchIncomeSummary(), fetchIncomeHistory()]);
        setState({ loading: false, error: "", summary: summary.data, history: history.data.items });
      } catch (error) {
        setState({
          loading: false,
          error: handleApiError(error),
          summary: {
            total_this_month: 0,
            total_last_month: 0,
            change_percent: 0,
            hourly_average: 0,
            best_day: "Start logging income",
            total_hours_this_month: 0,
          },
          history: [],
        });
      }
    };
    load();
  }, []);

  if (state.loading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}><LoadingSpinner label="Loading income history..." /></View>;
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800" }}>Income</Text>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.gray }}>This month</Text>
        <Text style={{ color: COLORS.teal, fontSize: 34, fontWeight: "800", marginTop: 8 }}>₹{state.summary.total_this_month.toLocaleString("en-IN")}</Text>
        <Text style={{ color: COLORS.green, marginTop: 8 }}>+{state.summary.change_percent}% vs last month</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>Best day: {state.summary.best_day}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 4 }}>Hourly average: ₹{state.summary.hourly_average}</Text>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{state.error}</Text> : null}

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 22, marginBottom: 12 }}>Recent entries</Text>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 16 }}>
        {state.history.map((item) => (
          <View key={item.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.card2 }}>
            <Text style={{ color: PLATFORMS[item.platform]?.color || COLORS.white, fontWeight: "700" }}>{PLATFORMS[item.platform]?.label || item.platform}</Text>
            <Text style={{ color: COLORS.white, marginTop: 4 }}>₹{Math.round(item.amount).toLocaleString("en-IN")} · {item.hours_worked} hrs</Text>
            <Text style={{ color: COLORS.gray, marginTop: 4 }}>{item.date} · {item.notes}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
