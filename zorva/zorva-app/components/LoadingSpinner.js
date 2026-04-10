import React from "react";
import { ActivityIndicator, View, Text } from "react-native";
import { COLORS } from "../config";

export default function LoadingSpinner({ label = "Loading..." }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", padding: 24 }}>
      <ActivityIndicator size="large" color={COLORS.teal} />
      <Text style={{ color: COLORS.gray, marginTop: 12 }}>{label}</Text>
    </View>
  );
}
