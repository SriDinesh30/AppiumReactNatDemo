import React from 'react';
import {SafeAreaView, Text, StyleSheet, TouchableOpacity} from 'react-native';

const WelcomeScreen = ({firstName, onLogout}) => {
  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Welcome, {firstName}!</Text>
      <Text style={styles.subtitle}>You have successfully logged in.</Text>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={onLogout}
        testID="logoutButton"
        accessibilityLabel="logoutButton"
        accessible={true}>
        <Text style={styles.logoutButtonText}>Logout</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default WelcomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: 'lightblue',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: 'lightgray',
    marginBottom: 40,
    textAlign: 'center',
  },
  logoutButton: {
    backgroundColor: 'lightblue',
    padding: 14,
    borderRadius: 6,
    alignItems: 'center',
    width: '60%',
  },
  logoutButtonText: {
    color: 'black',
    fontSize: 18,
    fontWeight: '600',
  },
});
