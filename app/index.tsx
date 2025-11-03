
import React, { useState, useEffect } from 'react';
import { View, Platform } from 'react-native';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebase';
import Welcome from '../components/Welcome';
import Auth from '../components/Auth';
import Dashboard from '../components/Dashboard';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Function to register for push notifications
async function registerForPushNotificationsAsync() {
  let token;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    alert('Failed to get push token for push notification!');
    return;
  }
  try {
    token = (await Notifications.getExpoPushTokenAsync({
        projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
    })).data;
    console.log(token);
  } catch (e) {
      console.error("Failed to get push token", e);
  }


  return token;
}

type Screen = 'welcome' | 'login' | 'signup';

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [screen, setScreen] = useState<Screen>('welcome'); // 'welcome', 'login', or 'signup'

  useEffect(() => {
    registerForPushNotificationsAsync();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleNavigate = (newScreen: Screen) => {
    setScreen(newScreen);
  };

  if (user) {
    return (
      <View style={{ flex: 1 }}>
        <Dashboard />
      </View>
    );
  }

  if (screen === 'welcome') {
    return (
      <View style={{ flex: 1 }}>
        <Welcome onNavigate={handleNavigate} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Auth isLogin={screen === 'login'} onNavigate={handleNavigate} />
    </View>
  );
};

export default App;
