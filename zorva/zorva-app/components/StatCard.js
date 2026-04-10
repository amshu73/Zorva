import React from "react";
import { View, Text } from "react-native";
import { COLORS } from "../config";

export default function StatCard({ title, value, accent = COLORS.teal, subtitle }) {
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 20, padding: 16, marginRight: 10 }}>
      <Text style={{ color: COLORS.gray, fontSize: 12 }}>{title}</Text>
      <Text style={{ color: accent, fontSize: 22, fontWeight: "700", marginTop: 8 }}>{value}</Text>
      {subtitle ? <Text style={{ color: COLORS.gray, fontSize: 11, marginTop: 6 }}>{subtitle}</Text> : null}
    </View>
  );
}
