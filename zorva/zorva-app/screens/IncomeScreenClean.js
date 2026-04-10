import React, { useEffect, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { COLORS, PLATFORMS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchIncomeHistory, fetchIncomeSummary } from "../services/income";
import { handleApiError } from "../services/api";

const emptySummary = {
  total_this_month: 0,
  total_last_month: 0,
  change_percent: 0,
  hourly_average: 0,
  best_day: "Start logging income",
  total_hours_this_month: 0,
};

export default function IncomeScreenClean() {
  const [state, setState] = useState({ loading: true, error: "", summary: emptySummary, history: [] });

  useEffect(() => {
    const load = async () => {
      try {
        const [summary, history] = await Promise.all([fetchIncomeSummary(), fetchIncomeHistory()]);
        setState({
          loading: false,
          error: "",
          summary: { ...emptySummary, ...(summary.data || {}) },
          history: history.data?.items || [],
        });
      } catch (error) {
        setState({
          loading: false,
          error: handleApiError(error),
          summary: emptySummary,
          history: [],
        });
      }
    };

    load();
  }, []);

  if (state.loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, justifyContent: "center" }}>
        <LoadingSpinner label="Loading income history..." />
      </View>
    );
  }

  const hasTrend = state.summary.total_this_month || state.summary.total_last_month;
  const changeText = hasTrend
    ? `${state.summary.change_percent >= 0 ? "+" : ""}${state.summary.change_percent}% vs last month`
    : "Your trends will appear after your first entries";
  const bestDay = state.history.length ? state.summary.best_day : "Start logging income";

  return (
    <ScrollView style={{ flex: 1, backgroundColor: COLORS.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "800" }}>Income</Text>

      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 18, marginTop: 18 }}>
        <Text style={{ color: COLORS.gray }}>This month</Text>
        <Text style={{ color: COLORS.teal, fontSize: 34, fontWeight: "800", marginTop: 8 }}>{formatCurrency(state.summary.total_this_month)}</Text>
        <Text style={{ color: COLORS.green, marginTop: 8 }}>{changeText}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10 }}>Best day: {bestDay}</Text>
        <Text style={{ color: COLORS.gray, marginTop: 4 }}>Hourly average: {formatCurrency(state.summary.hourly_average)}</Text>
      </View>

      {state.error ? <Text style={{ color: COLORS.red, marginTop: 14 }}>{state.error}</Text> : null}

      <Text style={{ color: COLORS.white, fontSize: 18, fontWeight: "700", marginTop: 22, marginBottom: 12 }}>Recent entries</Text>
      <View style={{ backgroundColor: COLORS.card, borderRadius: 24, padding: 16 }}>
        {state.history.length ? (
          state.history.map((item) => (
            <View key={item.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.card2 }}>
              <Text style={{ color: PLATFORMS[item.platform]?.color || COLORS.white, fontWeight: "700" }}>
                {PLATFORMS[item.platform]?.label || item.platform}
              </Text>
              <Text style={{ color: COLORS.white, marginTop: 4 }}>
                {formatCurrency(item.amount)} · {item.hours_worked} hrs
              </Text>
              <Text style={{ color: COLORS.gray, marginTop: 4 }}>
                {item.date} · {item.notes || "Income entry"}
              </Text>
            </View>
          ))
        ) : (
          <Text style={{ color: COLORS.gray, lineHeight: 22 }}>
            No income entries yet. Add manual income or import a bank statement to start building your earning history.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}
