import React, { useEffect, useRef } from "react";
import { Animated, Pressable, Text } from "react-native";
import { COLORS } from "../config";

export default function SOSButton({ onLongPress }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, [pulse]);

  return (
    <Animated.View
      style={{
        transform: [{ scale: pulse }],
        width: 220,
        height: 220,
        borderRadius: 110,
        backgroundColor: "rgba(248,113,113,0.12)",
        alignItems: "center",
        justifyContent: "center",
        alignSelf: "center",
      }}
    >
      <Pressable
        onLongPress={onLongPress}
        delayLongPress={2000}
        style={{
          width: 170,
          height: 170,
          borderRadius: 85,
          backgroundColor: COLORS.red,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 8,
          borderColor: "rgba(255,255,255,0.08)",
        }}
      >
        <Text style={{ color: COLORS.white, fontSize: 30, fontWeight: "900" }}>SOS</Text>
        <Text style={{ color: COLORS.white, marginTop: 6, fontSize: 12, fontWeight: "700" }}>PRESS & HOLD</Text>
      </Pressable>
    </Animated.View>
  );
}
