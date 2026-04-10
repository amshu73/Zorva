import "react-native-gesture-handler";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PaperProvider } from "react-native-paper";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppNavigator from "./navigation/AppNavigator";
import AuthNavigator from "./navigation/AuthNavigator";
import { COLORS } from "./config";
import { hydrateWorkerSession, saveSession } from "./services/auth";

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
  }, []);

  if (isLoading) {
    return <View style={{ flex: 1, backgroundColor: COLORS.bg }} />;
  }

  return (
    <SafeAreaProvider>
      <PaperProvider>
        <NavigationContainer theme={theme} onStateChange={checkAuth}>
          {isSignedIn ? <AppNavigator onSignedOut={checkAuth} /> : <AuthNavigator onSignedIn={checkAuth} />}
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
