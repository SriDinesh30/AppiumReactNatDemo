// src/screens/RegistrationScreen.js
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

const RegistrationScreen = ({onRegistered}) => {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    mobile_number: '',
  });

  const handleChange = (field, value) => setForm({...form, [field]: value});

  const handleRegister = async () => {
    const {email, password, first_name, last_name, mobile_number} = form;
    if (!email || !password || !first_name || !last_name || !mobile_number) {
      Alert.alert('Validation Error', 'All fields are required.');
      return;
    }

    try {
      const res = await fetch(`${BASE_URL}/register`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) {
        Alert.alert(
          'Success',
          data.message || 'Registered!',
          [
            {
              text: 'OK',
              onPress: () => {
                if (typeof onRegistered === 'function') {
                  onRegistered();
                }
              },
            },
          ],
          {cancelable: false},
        );
      } else {
        Alert.alert('Error', data.error || 'Registration failed.');
      }
    } catch (e) {
      console.error('Registration error:', e);
      Alert.alert('Error', 'Unable to register. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Register</Text>

      {['first_name', 'last_name', 'email', 'password', 'mobile_number'].map(
        field => (
          <View style={styles.inputGroup} key={field}>
            <Text style={styles.label}>{field.replace('_', ' ')}</Text>
            <TextInput
              accessible
              accessibilityLabel={`${field}Input`}
              testID={`${field}Input`}
              style={styles.input}
              placeholder={`Enter ${field.replace('_', ' ')}`}
              value={form[field]}
              onChangeText={val => handleChange(field, val)}
              secureTextEntry={field === 'password'}
              autoCapitalize={field === 'email' ? 'none' : 'sentences'}
            />
          </View>
        ),
      )}

      <TouchableOpacity
        onPress={handleRegister}
        style={styles.button}
        accessible
        accessibilityLabel="registerButton"
        testID="registerButton">
        <Text style={styles.buttonText}>Register</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

export default RegistrationScreen;

const styles = StyleSheet.create({
  container: {flex: 1, padding: 20, backgroundColor: 'black'},
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: 'lightblue',
    alignSelf: 'center',
    marginBottom: 20,
  },
  inputGroup: {marginBottom: 15},
  label: {color: 'lightblue', fontSize: 16, marginBottom: 4},
  input: {backgroundColor: 'white', borderRadius: 6, padding: 10},
  button: {
    backgroundColor: 'lightblue',
    padding: 14,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonText: {color: 'black', fontSize: 18},
});
