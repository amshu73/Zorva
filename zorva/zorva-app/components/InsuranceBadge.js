import React from "react";
import { View, Text } from "react-native";
import { COLORS } from "../config";

export default function InsuranceBadge({ active }) {
  return (
    <View style={{ backgroundColor: active ? "rgba(74,222,128,0.14)" : "rgba(248,113,113,0.14)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 }}>
      <Text style={{ color: active ? COLORS.green : COLORS.red, fontWeight: "700" }}>{active ? "ACTIVE" : "INACTIVE"}</Text>
    </View>
  );
}
