/* eslint-disable react-native/no-inline-styles */
// src/screens/HomeScreen.js
import React, {useState} from 'react';
import {
  SafeAreaView,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  View,
  Alert,
} from 'react-native';
import {BASE_URL} from '../config';

const HomeScreen = ({onLoginSuccess, onNavigateToRegister}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    const email = username.trim();
    if (!email || !password) {
      Alert.alert('Validation Error', 'Please enter both fields.');
      return;
    }

    try {
      setSubmitting(true);

      const res = await fetch(`${BASE_URL}/user/${encodeURIComponent(email)}`);
      const data = await res.json();

      if (!data?.exists) {
        Alert.alert('Login Failed', 'User does not exist');
        return;
      }
      if (data.user.password !== password) {
        Alert.alert('Login Failed', 'Incorrect password');
        return;
      }

      onLoginSuccess?.(data.user.first_name ?? 'User');
    } catch (err) {
      console.error('Login error:', err);
      Alert.alert('Error', 'Unable to login. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Shine Mobile App Demo</Text>
      <Text style={styles.subtitle}>Mobile Test Automation POC</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Username</Text>
        <TextInput
          testID="usernameInput"
          accessibilityLabel="usernameInput"
          accessible
          style={styles.input}
          placeholder="Enter username (email)"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          keyboardType="email-address"
          autoCorrect={false}
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Password</Text>
        <TextInput
          testID="loginPasswordInput"
          accessibilityLabel="loginPasswordInput"
          accessible
          style={styles.input}
          placeholder="Enter password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
      </View>

      <TouchableOpacity
        onPress={handleLogin}
        disabled={submitting}
        style={[styles.loginButton, submitting && {opacity: 0.6}]}
        testID="loginButton"
        accessibilityLabel="loginButton"
        accessible>
        <Text style={styles.loginButtonText}>
          {submitting ? 'Signing in…' : 'Login'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onNavigateToRegister}
        testID="signUpLink"
        accessibilityLabel="signUpLink"
        accessible
        style={styles.linkContainer}>
        <Text style={styles.link}>Sign Up to become a member</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {flex: 1, padding: 20, backgroundColor: 'black'},
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: 'lightblue',
    alignSelf: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: 'lightgray',
    alignSelf: 'center',
    marginBottom: 20,
  },
  inputGroup: {marginBottom: 15},
  label: {color: 'lightblue', fontSize: 16, marginBottom: 4},
  input: {backgroundColor: 'white', borderRadius: 6, padding: 10},
  loginButton: {
    backgroundColor: 'lightblue',
    padding: 14,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 20,
  },
  loginButtonText: {color: 'black', fontSize: 18},
  linkContainer: {marginTop: 20, alignItems: 'center'},
  link: {color: 'lightblue', fontSize: 16, textDecorationLine: 'underline'},
});
