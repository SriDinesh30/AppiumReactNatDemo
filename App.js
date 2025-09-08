import React, {useState} from 'react';
import HomeScreen from './src/screens/HomeScreen';
import RegisterScreen from './src/screens/RegistrationScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';

export default function App() {
  // simple routes: 'home' | 'register' | 'welcome'
  const [route, setRoute] = useState('home');
  const [firstName, setFirstName] = useState('');

  // Navigate back to Home and clear any stored user info
  const goHome = () => {
    setFirstName('');
    setRoute('home');
  };

  // Go to Register screen
  const goRegister = () => setRoute('register');

  // Go to Welcome screen after login
  const goWelcome = name => {
    setFirstName(name);
    setRoute('welcome');
  };

  // Routes
  if (route === 'register') {
    return <RegisterScreen onRegistered={goHome} />;
  }

  if (route === 'welcome') {
    return <WelcomeScreen firstName={firstName} onLogout={goHome} />;
  }

  // Default route → HomeScreen (login screen)
  return (
    <HomeScreen onLoginSuccess={goWelcome} onNavigateToRegister={goRegister} />
  );
}
