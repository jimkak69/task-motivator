
import React, { useState, useEffect } from 'react';
import { View } from 'react-native';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../firebase';
import Welcome from '../components/Welcome';
import Auth from '../components/Auth';
import Dashboard from '../components/Dashboard';

const App = () => {
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState('welcome'); // 'welcome', 'login', or 'signup'

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleNavigate = (newScreen) => {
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
