import React from "react";
import { View, Text } from "react-native";
import { COLORS } from "../config";

export default function PlatformCard({ label, amount, color, percentage }) {
  return (
    <View style={{ flex: 1, backgroundColor: COLORS.card, borderRadius: 18, padding: 14, marginRight: 10 }}>
      <Text style={{ color, fontWeight: "700" }}>{label}</Text>
      <Text style={{ color: COLORS.white, fontSize: 20, fontWeight: "700", marginVertical: 8 }}>{amount}</Text>
      <View style={{ height: 6, borderRadius: 999, backgroundColor: COLORS.card2 }}>
        <View style={{ width: `${percentage}%`, backgroundColor: color, height: 6, borderRadius: 999 }} />
      </View>
    </View>
  );
}
