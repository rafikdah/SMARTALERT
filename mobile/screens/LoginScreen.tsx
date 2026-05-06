import React, { useState } from 'react';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator,
  Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function LoginScreen({ navigation }: any) {
  const [matricule, setMatricule] = useState('');
  const [password, setPassword]   = useState('');
  const [loading, setLoading]     = useState(false);

 
    const navigateByRole = (user: any, token: string) => {
      switch (user.role) {
        case 'OPERATOR':
          navigation.navigate('CreateAlert', { user, token });
          break;

        case 'MAINTENANCE_TECH':
          navigation.navigate('MaintenanceTech', { user, token });
          break;

        case 'QUALITY_TECH':
          navigation.navigate('QualityTech', { user, token });
          break;

        case 'TEAM_LEADER':
          navigation.navigate('TeamLeader', { user, token });
          break;

        case 'MAINTENANCE_MANAGER':
          navigation.navigate('ManagerMaintenance', { user, token });
          break;

        case 'QUALITY_MANAGER':
          navigation.navigate('QualityManager', { user, token });
          break;

        case 'PRODUCTION_MANAGER':
          navigation.navigate('ProductionManager', { user, token });
          break;

        case 'PLANT_MANAGER':
          navigation.navigate('PlantManager', { user, token });
          break;

        default:
          Alert.alert('Error', 'Unknown role');
      }
    };
    async function registerForPushNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1E3A5F',
    });
  }

  if (!Device.isDevice) {
    Alert.alert('Error', 'Push notifications require a physical device');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    Alert.alert('Permission denied for notifications');
    return null;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

  if (!projectId) {
    Alert.alert(
      'Push notifications not configured',
      'Missing Expo project ID. Build and install the development client, then link this app to an Expo project if needed.',
    );
    return null;
  }

  const token = (
    await Notifications.getExpoPushTokenAsync({ projectId })
  ).data;
  console.log('Expo Push Token:', token);

  return token;
}
  const handleLogin = async () => {
  if (!matricule.trim() || !password.trim()) {
    Alert.alert('Error', 'Please fill in all fields');
    return;
  }

  setLoading(true);

  try {
    const response = await axios.post(`${API_URL}/auth/login`, {
      matricule,
      password,
    });

    const { user, access_token } = response.data;

    // 🔥 1. récupérer token (non-blocking)
    let expoPushToken: string | null = null;
    try {
      expoPushToken = await registerForPushNotifications();
    } catch (pushError) {
      console.warn('[PUSH] Registration failed, skipping:', pushError);
    }
    if (expoPushToken) {
      try {
        await axios.put(
          `${API_URL}/users/push-token`,
          { token: expoPushToken },
          {
            headers: { Authorization: `Bearer ${access_token}` },
          }
        );
      } catch (pushSaveError) {
        console.warn('[PUSH] Failed to save token:', pushSaveError);
      }
    }

    // 🔥 3. navigation normale
    navigateByRole(user, access_token);

  } catch (error: any) {
    console.log('[LOGIN ERROR]', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
    const msg =
      error?.response?.data?.message ||
      `Cannot connect to server at ${API_URL}. Check that the backend is running and reachable from Expo.`;
    Alert.alert('Login Failed', msg);
  } finally {
    setLoading(false);
  }
};
  const fillDemo = (m: string, p: string) => {
    setMatricule(m);
    setPassword(p);
  };

  const DEMO_CREDENTIALS = [
    { label: 'Operator',            matricule: 'OP001',  password: 'ali12345' },
    { label: 'Team Leader',         matricule: 'TL001',  password: 'team123' },
    { label: 'Maintenance Tech',    matricule: 'MT001',  password: 'nour1234' },
    { label: 'Quality Tech',        matricule: 'QT001',  password: 'sana1234' },
    { label: 'Maintenance Manager', matricule: 'MM001',  password: 'firas123' },
    { label: 'Production Manager',  matricule: 'PM001',  password: 'prod123' },
    { label: 'Quality Manager',     matricule: 'QM001',  password: 'qual123' },
    { label: 'Plant Manager',       matricule: 'ADM001', password: 'rafik123' },
  ];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.logoContainer}>
            <Text style={styles.logoIcon}>📊</Text>
          </View>
          <Text style={styles.appTitle}>Production Monitor</Text>
          <Text style={styles.appSubtitle}>Maintenance Alert System</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sign In</Text>
          <Text style={styles.cardSubtitle}>
            Enter your credentials to access the system
          </Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Employee ID (Matricule)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., OP001, TECH001, QA001"
              placeholderTextColor="#AAAAAA"
              value={matricule}
              onChangeText={setMatricule}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#AAAAAA"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.loginButton, loading && styles.loginButtonDisabled]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.loginButtonText}>Login</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.demoCard}>
          <Text style={styles.demoTitle}>Demo Credentials</Text>
          {DEMO_CREDENTIALS.map((cred, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => fillDemo(cred.matricule, cred.password)}
              activeOpacity={0.6}
            >
              <Text style={styles.demoItem}>
                <Text style={styles.demoLabel}>{cred.label}: </Text>
                <Text style={styles.demoValue}>
                  {cred.matricule} / {cred.password}
                </Text>
              </Text>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container:           { flex: 1, backgroundColor: '#F2F4F7' },
  scrollContent:       { flexGrow: 1, alignItems: 'center', paddingVertical: 60, paddingHorizontal: 20 },
  header:              { alignItems: 'center', marginBottom: 32 },
  logoContainer:       { width: 64, height: 64, borderRadius: 16, backgroundColor: '#1E3A5F', alignItems: 'center', justifyContent: 'center', marginBottom: 12, elevation: 6 },
  logoIcon:            { fontSize: 32 },
  appTitle:            { fontSize: 24, fontWeight: '700', color: '#1E3A5F', letterSpacing: 0.5 },
  appSubtitle:         { fontSize: 13, color: '#888888', marginTop: 4 },
  card:                { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, elevation: 3, marginBottom: 16 },
  cardTitle:           { fontSize: 20, fontWeight: '700', color: '#1A1A1A', marginBottom: 6 },
  cardSubtitle:        { fontSize: 13, color: '#888888', marginBottom: 24 },
  inputGroup:          { marginBottom: 16 },
  label:               { fontSize: 13, fontWeight: '600', color: '#333333', marginBottom: 6 },
  input:               { height: 48, borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 10, paddingHorizontal: 14, fontSize: 14, color: '#1A1A1A', backgroundColor: '#FAFAFA' },
  loginButton:         { height: 50, backgroundColor: '#1E3A5F', borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 8, elevation: 4 },
  loginButtonDisabled: { backgroundColor: '#A0B0C0' },
  loginButtonText:     { color: '#FFFFFF', fontSize: 16, fontWeight: '600', letterSpacing: 0.5 },
  demoCard:            { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, elevation: 2 },
  demoTitle:           { fontSize: 12, fontWeight: '700', color: '#888888', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  demoItem:            { fontSize: 12, lineHeight: 22, color: '#666666' },
  demoLabel:           { fontWeight: '600', color: '#444444' },
  demoValue:           { color: '#1E3A5F' },
});
