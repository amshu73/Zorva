import "react-native-gesture-handler";
import React, { useEffect, useRef, useState } from "react";
import { Alert, AppState, Linking, View } from "react-native";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PaperProvider } from "react-native-paper";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as Location from "expo-location";
import AppNavigator from "./navigation/AppNavigator";
import AuthNavigator from "./navigation/AuthNavigator";
import { COLORS } from "./config";
import { hydrateWorkerSession, saveSession } from "./services/auth";
import { api } from "./services/api";

// Show Expo push notifications as banners even when the app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: COLORS.bg,
    card: COLORS.card,
    text: COLORS.white,
    primary: COLORS.teal,
    border: COLORS.card2,
  },
};

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const notificationListener = useRef();
  const navigationRef = useRef();
  const sosPollingRef = useRef(null);
  const seenSosIds = useRef(new Set());
  const appStateRef = useRef(AppState.currentState);

  const openSOSLocation = (latitude, longitude, workerName) => {
    const label = encodeURIComponent(`${workerName} SOS`);
    const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=driving`;
    Linking.openURL(url).catch(() => {
      // Fallback to geo: URI if Google Maps not available
      Linking.openURL(`geo:${latitude},${longitude}?q=${latitude},${longitude}(${label})`);
    });
  };

  const pollNearbySOS = async () => {
    try {
      const token = await AsyncStorage.getItem("zorva_token");
      if (!token) return;

      const { status } = await Location.getForegroundPermissionsAsync();
      if (status !== "granted") return;

      const location = await Location.getLastKnownPositionAsync();
      if (!location) return;

      const { latitude, longitude } = location.coords;
      const res = await api.get("/sos/nearby-active", {
        params: { latitude, longitude, radius_km: 2.0 },
      });

      const alerts = res.data?.data?.alerts || [];
      for (const alert of alerts) {
        if (!seenSosIds.current.has(alert.sos_id)) {
          seenSosIds.current.add(alert.sos_id);
          Alert.alert(
            "\uD83D\uDEA8 SOS Alert",
            `${alert.worker_name} needs help ${alert.distance_km}km away!`,
            [
              { text: "Dismiss", style: "cancel" },
              {
                text: "Respond",
                onPress: () => openSOSLocation(alert.latitude, alert.longitude, alert.worker_name),
              },
            ],
            { cancelable: false }
          );
        }
      }
    } catch (_) {
      // silently ignore network/permission errors during background polling
    }
  };

  const isCompleteWorker = (worker) =>
    Boolean(
      worker
      && worker.worker_id
      && worker.name
      && worker.phone
      && worker.email
      && Array.isArray(worker.platforms)
    );

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem("zorva_token");
      const rawWorker = await AsyncStorage.getItem("zorva_worker");
      const worker = rawWorker ? JSON.parse(rawWorker) : null;

      if (!token) {
        setIsSignedIn(false);
        return;
      }

      if (isCompleteWorker(worker)) {
        setIsSignedIn(true);
        return;
      }

      const hydratedWorker = await hydrateWorkerSession(token, worker || {});
      if (isCompleteWorker(hydratedWorker)) {
        await saveSession(token, hydratedWorker);
        setIsSignedIn(true);
        return;
      }

      await AsyncStorage.multiRemove(["zorva_token", "zorva_worker"]);
      setIsSignedIn(false);
    } catch {
      await AsyncStorage.multiRemove(["zorva_token", "zorva_worker"]);
      setIsSignedIn(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();

    // Listen for SOS push notifications while app is open
    notificationListener.current = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data || {};
      const title = notification.request.content.title || "";
      const body = notification.request.content.body || "";

      if (data.sos_id || title.toLowerCase().includes("sos")) {
        const workerName = data.worker_name || "A nearby worker";
        const lat = data.latitude ? parseFloat(data.latitude) : null;
        const lng = data.longitude ? parseFloat(data.longitude) : null;
        Alert.alert(
          "\uD83D\uDEA8 SOS Alert",
          `${workerName} needs help nearby!\n\n${body}`,
          [
            { text: "Dismiss", style: "cancel" },
            {
              text: "Respond",
              onPress: () => lat && lng
                ? openSOSLocation(lat, lng, workerName)
                : navigationRef.current?.navigate("More", { screen: "SOS" }),
            },
          ],
          { cancelable: false }
        );
      }
    });

    // Pause polling when app goes to background, resume when active
    const appStateSub = AppState.addEventListener("change", (nextState) => {
      if (appStateRef.current.match(/inactive|background/) && nextState === "active") {
        if (isSignedIn && !sosPollingRef.current) {
          sosPollingRef.current = setInterval(pollNearbySOS, 10000);
        }
      } else if (nextState.match(/inactive|background/)) {
        if (sosPollingRef.current) {
          clearInterval(sosPollingRef.current);
          sosPollingRef.current = null;
        }
      }
      appStateRef.current = nextState;
    });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      appStateSub.remove();
    };
  }, []);

  // Start / stop SOS polling based on auth state
  useEffect(() => {
    if (!isSignedIn) {
      if (sosPollingRef.current) {
        clearInterval(sosPollingRef.current);
        sosPollingRef.current = null;
      }
      seenSosIds.current.clear();
      return;
    }
    sosPollingRef.current = setInterval(pollNearbySOS, 10000);
    return () => {
      if (sosPollingRef.current) {
        clearInterval(sosPollingRef.current);
        sosPollingRef.current = null;
      }
    };
  }, [isSignedIn]);

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <PaperProvider>
        <NavigationContainer ref={navigationRef} theme={theme} onStateChange={checkAuth}>
          {isSignedIn ? <AppNavigator onSignedOut={checkAuth} /> : <AuthNavigator onSignedIn={checkAuth} />}
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
