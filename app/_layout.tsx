
import { Stack } from "expo-router";
console.log("Root layout loaded");

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}
