import React, { useEffect, useState } from "react";
import { ScrollView, Text, View, Pressable, Modal, TextInput, Alert, ActivityIndicator } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { COLORS, PLATFORMS, formatCurrency } from "../config";
import LoadingSpinner from "../components/LoadingSpinner";
import { fetchIncomeHistory, fetchIncomeSummary, submitManualIncomeEntry, submitBankStatement, getSampleBankTransactions } from "../services/income";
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
  const [manualEntryModal, setManualEntryModal] = useState(false);
  const [bankStatementModal, setBankStatementModal] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  
  // Manual entry form state
  const [platform, setPlatform] = useState("swiggy");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [hours, setHours] = useState("");
  const [notes, setNotes] = useState("");

  const loadData = async () => {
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

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitManualEntry = async () => {
    if (!amount || !hours) {
      Alert.alert("Missing fields", "Please enter amount and hours worked");
      return;
    }
    
    setSubmitLoading(true);
    try {
      await submitManualIncomeEntry(platform, amount, date, hours, notes);
      Alert.alert("Success", "Income entry recorded. Your GigScore has been updated.");
      
      // Reset form
      setPlatform("swiggy");
      setAmount("");
      setHours("");
      setNotes("");
      setDate(new Date().toISOString().split("T")[0]);
      setManualEntryModal(false);
      
      // Reload data
      await loadData();
    } catch (error) {
      Alert.alert("Error", handleApiError(error));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleSubmitBankStatement = async () => {
    setSubmitLoading(true);
    try {
      const transactions = getSampleBankTransactions();
      const result = await submitBankStatement(transactions);
      
      Alert.alert(
        "Success",
        `Parsed ${result.data.parsed_count} transactions (${formatCurrency(result.data.total_amount)}). Your GigScore has been updated.`
      );
      
      setBankStatementModal(false);
      await loadData();
    } catch (error) {
      Alert.alert("Error", handleApiError(error));
    } finally {
      setSubmitLoading(false);
    }
  };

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
    <>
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

        <View style={{ flexDirection: "row", gap: 12, marginTop: 18 }}>
          <Pressable
            onPress={() => setManualEntryModal(true)}
            style={{ flex: 1, backgroundColor: COLORS.teal, borderRadius: 16, paddingVertical: 14, alignItems: "center" }}
          >
            <Text style={{ color: COLORS.bg, fontWeight: "800", fontSize: 14 }}>+ Add Income</Text>
          </Pressable>
          <Pressable
            onPress={() => setBankStatementModal(true)}
            style={{ flex: 1, backgroundColor: COLORS.card2, borderRadius: 16, paddingVertical: 14, alignItems: "center" }}
          >
            <Text style={{ color: COLORS.teal, fontWeight: "800", fontSize: 14 }}>Import Bank</Text>
          </Pressable>
        </View>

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

      {/* Manual Entry Modal */}
      <Modal visible={manualEntryModal} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: COLORS.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 }}>
            <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: "800" }}>Add Income</Text>
            <Text style={{ color: COLORS.gray, marginTop: 4 }}>Manually log a shift or delivery</Text>

            <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 18 }}>Platform</Text>
            <View style={{ backgroundColor: COLORS.card, borderRadius: 16, marginTop: 8, overflow: "hidden" }}>
              <Picker
                selectedValue={platform}
                onValueChange={setPlatform}
                style={{ color: COLORS.white, minHeight: 120 }}
                dropdownIconColor={COLORS.teal}
              >
                <Picker.Item label="Swiggy" value="swiggy" />
                <Picker.Item label="Ola" value="ola" />
                <Picker.Item label="Zomato" value="zomato" />
                <Picker.Item label="Rapido" value="rapido" />
                <Picker.Item label="Dunzo" value="dunzo" />
              </Picker>
            </View>

            <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 14 }}>Amount (₹)</Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              placeholder="250"
              placeholderTextColor={COLORS.gray}
              keyboardType="decimal-pad"
              style={{
                backgroundColor: COLORS.card,
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: COLORS.white,
                marginTop: 8,
              }}
            />

            <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 14 }}>Hours Worked</Text>
            <TextInput
              value={hours}
              onChangeText={setHours}
              placeholder="2"
              placeholderTextColor={COLORS.gray}
              keyboardType="decimal-pad"
              style={{
                backgroundColor: COLORS.card,
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: COLORS.white,
                marginTop: 8,
              }}
            />

            <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 14 }}>Date</Text>
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="2026-04-10"
              placeholderTextColor={COLORS.gray}
              style={{
                backgroundColor: COLORS.card,
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: COLORS.white,
                marginTop: 8,
              }}
            />

            <Text style={{ color: COLORS.white, fontWeight: "700", marginTop: 14 }}>Notes (optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Quick delivery, 5 orders"
              placeholderTextColor={COLORS.gray}
              style={{
                backgroundColor: COLORS.card,
                borderRadius: 16,
                paddingHorizontal: 16,
                paddingVertical: 12,
                color: COLORS.white,
                marginTop: 8,
              }}
            />

            <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
              <Pressable onPress={() => setManualEntryModal(false)} style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 16, paddingVertical: 14 }}>
                <Text style={{ color: COLORS.white, fontWeight: "800", textAlign: "center" }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSubmitManualEntry} disabled={submitLoading} style={{ flex: 1, backgroundColor: COLORS.teal, borderRadius: 16, paddingVertical: 14 }}>
                {submitLoading ? <ActivityIndicator color={COLORS.bg} /> : <Text style={{ color: COLORS.bg, fontWeight: "800", textAlign: "center" }}>Save Entry</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Bank Statement Modal */}
      <Modal visible={bankStatementModal} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: COLORS.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 }}>
            <Text style={{ color: COLORS.white, fontSize: 24, fontWeight: "800" }}>Import Bank Statement</Text>
            <Text style={{ color: COLORS.gray, marginTop: 4 }}>Load your recent Swiggy, Ola, and Zomato earnings</Text>

            <View style={{ backgroundColor: COLORS.card, borderRadius: 16, padding: 16, marginTop: 18 }}>
              <Text style={{ color: COLORS.teal, fontWeight: "700" }}>Sample transactions available:</Text>
              <Text style={{ color: COLORS.white, marginTop: 12, lineHeight: 20 }}>
                • Swiggy: 2 transactions{"\n"}
                • Ola: 1 transaction{"\n"}
                • Zomato: 1 transaction{"\n"}
                • Rapido: 1 transaction{"\n"}
                • Dunzo: 1 transaction{"\n"}
                
                Total: ₹1,486.75
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
              <Pressable onPress={() => setBankStatementModal(false)} style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 16, paddingVertical: 14 }}>
                <Text style={{ color: COLORS.white, fontWeight: "800", textAlign: "center" }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSubmitBankStatement} disabled={submitLoading} style={{ flex: 1, backgroundColor: COLORS.teal, borderRadius: 16, paddingVertical: 14 }}>
                {submitLoading ? <ActivityIndicator color={COLORS.bg} /> : <Text style={{ color: COLORS.bg, fontWeight: "800", textAlign: "center" }}>Import</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
