import React from "react";
import { Text, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import DashboardScreen from "../screens/DashboardScreen";
import IncomeScreen from "../screens/IncomeScreenClean";
import GigScoreScreen from "../screens/GigScoreScreenClean";
import InsuranceScreen from "../screens/InsuranceScreenClean";
import SOSScreen from "../screens/SOSScreen";
import LegalScreen from "../screens/LegalScreen";
import OptimiserScreen from "../screens/OptimiserScreenClean";
import FamilyScreen from "../screens/FamilyScreen";
import CollectiveScreen from "../screens/CollectiveScreen";
import ProfileScreen from "../screens/ProfileScreenClean";
import MoreHubScreen from "../screens/MoreHubScreen";
import AssistantScreen from "../screens/AssistantScreen";
import WomenModeScreen from "../screens/WomenModeScreen";
import { COLORS } from "../config";

const RootStack = createStackNavigator();
const Tabs = createBottomTabNavigator();
const MoreStack = createStackNavigator();

function MoreMenuStack({ onSignedOut }) {
  return (
    <MoreStack.Navigator
      initialRouteName="Pulse"
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.card },
        headerTintColor: COLORS.white,
        cardStyle: { backgroundColor: COLORS.bg },
        headerTitleStyle: { fontWeight: "800" },
      }}
    >
      <MoreStack.Screen name="Pulse" component={MoreHubScreen} options={{ title: "Zorva Pulse" }} />
      <MoreStack.Screen name="Saathi" component={AssistantScreen} />
      <MoreStack.Screen name="Women Mode" component={WomenModeScreen} options={{ title: "Sakhi Mode" }} />
      <MoreStack.Screen name="SOS" component={SOSScreen} />
      <MoreStack.Screen name="Legal Shield" component={LegalScreen} />
      <MoreStack.Screen name="Optimiser" component={OptimiserScreen} />
      <MoreStack.Screen name="Family" component={FamilyScreen} />
      <MoreStack.Screen name="Collective" component={CollectiveScreen} />
      <MoreStack.Screen name="Profile">
        {(props) => <ProfileScreen {...props} onSignedOut={onSignedOut} />}
      </MoreStack.Screen>
    </MoreStack.Navigator>
  );
}

function TabIcon({ code, focused }) {
  return (
    <View
      style={{
        minWidth: 34,
        height: 34,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? "rgba(0, 212, 168, 0.16)" : "transparent",
        borderWidth: 1,
        borderColor: focused ? "rgba(0, 212, 168, 0.28)" : "transparent",
      }}
    >
      <Text style={{ color: focused ? COLORS.teal : COLORS.gray, fontSize: 12, fontWeight: "800", letterSpacing: 0.6 }}>{code}</Text>
    </View>
  );
}

function MainTabs({ onSignedOut }) {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.card2,
          height: 74,
          paddingBottom: 10,
          paddingTop: 8,
        },
        tabBarActiveTintColor: COLORS.teal,
        tabBarInactiveTintColor: COLORS.gray,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
      }}
    >
      <Tabs.Screen name="Home" component={DashboardScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon code="HM" focused={focused} /> }} />
      <Tabs.Screen name="Income" component={IncomeScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon code="IN" focused={focused} /> }} />
      <Tabs.Screen name="Score" component={GigScoreScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon code="GS" focused={focused} /> }} />
      <Tabs.Screen name="Shield" component={InsuranceScreen} options={{ tabBarIcon: ({ focused }) => <TabIcon code="SH" focused={focused} /> }} />
      <Tabs.Screen name="More" options={{ tabBarIcon: ({ focused }) => <TabIcon code="PL" focused={focused} /> }}>
        {(props) => <MoreMenuStack {...props} onSignedOut={onSignedOut} />}
      </Tabs.Screen>
    </Tabs.Navigator>
  );
}

export default function AppNavigator({ onSignedOut }) {
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="MainTabs">
        {(props) => <MainTabs {...props} onSignedOut={onSignedOut} />}
      </RootStack.Screen>
    </RootStack.Navigator>
  );
}
