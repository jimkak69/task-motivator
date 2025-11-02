
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const Welcome = ({ onNavigate }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Own your day</Text>
      <Text style={styles.subtitle}>
        Plan, learn, and grow with Task Motivator. Join us.
      </Text>
      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => onNavigate('signup')}
      >
        <Text style={styles.primaryButtonText}>Make it happen</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => onNavigate('login')}
      >
        <Text style={styles.secondaryButtonText}>
          Have an account? Log in
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    padding: 16,
  },
  title: {
    fontSize: 40,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 18,
    textAlign: 'center',
    color: '#555',
    marginBottom: 32,
  },
  primaryButton: {
    backgroundColor: '#000',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 25,
    marginBottom: 16,
    width: '100%',
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryButton: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 25,
    width: '100%',
    alignItems: 'center',
    borderColor: '#000',
    borderWidth: 1,
  },
  secondaryButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default Welcome;
