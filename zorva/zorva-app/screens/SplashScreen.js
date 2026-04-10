import React, { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS } from "../config";

export default function SplashScreen({ navigation }) {
  const scale = useRef(new Animated.Value(0.7)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 1200, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(async () => {
      const token = await AsyncStorage.getItem("zorva_token");
      navigation.replace(token ? "MainTabs" : "Login");
    }, 2500);

    return () => clearTimeout(timer);
  }, [fade, navigation, scale]);

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
      <Animated.Text style={{ fontSize: 72, color: COLORS.teal, transform: [{ scale }] }}>⛨</Animated.Text>
      <Animated.View style={{ opacity: fade, alignItems: "center" }}>
        <Text style={{ color: COLORS.teal, fontSize: 40, fontWeight: "800", marginTop: 8 }}>zorva</Text>
        <Text style={{ color: COLORS.gray, marginTop: 10, fontStyle: "italic" }}>Your work. Your worth.</Text>
      </Animated.View>
    </View>
  );
}
