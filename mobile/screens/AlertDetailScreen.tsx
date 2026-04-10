import React from 'react';
import axios from 'axios';
import { Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const API_URL = 'http://10.245.23.9:3000';

export default function AlertDetailScreen({ route, navigation }: any) {
  const { alerte, token } = route.params; // 🔑 Récupère le token ici

  const handleStart = async () => {
    try {
      const response = await axios.post(
        `${API_URL}/alerts/${alerte.id}/start`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
  
      console.log('✅ Intervention démarrée:', response.data);
  
      Alert.alert('Success', 'Intervention started successfully');
  
      // 👉 Navigation vers InterventionDetails
      navigation.navigate('InterventionDetails', {
        alerte: alerte,
        token: token,
        intervention: response.data, // si tu veux envoyer les données retournées
      });
  
    } catch (error: any) {
      console.log(error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Error');
    }
  };
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Intervention</Text>
      <Text style={styles.id}>ALT{String(alerte.id).padStart(3, '0')}</Text>

      <View style={styles.card}>
        <Text style={styles.section}>Alert Information</Text>

        <Text style={styles.label}>Machine</Text>
        <Text style={styles.value}>{alerte.machine?.nom}</Text>

        <Text style={styles.label}>Created By</Text>
        <Text style={styles.value}>
          {alerte.createur?.nom} {alerte.createur?.prenom}
        </Text>

        <Text style={styles.label}>Issue Description</Text>
        <Text style={styles.value}>{alerte.description}</Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleStart}>
        <Text style={styles.buttonText}>▶ Begin Intervention</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F2F4F7' },
  title: { fontSize: 18, fontWeight: '700' },
  id: { color: '#888', marginBottom: 10 },
  card: { backgroundColor: '#FFF', borderRadius: 12, padding: 16, marginTop: 10 },
  section: { fontWeight: '700', marginBottom: 10 },
  label: { fontSize: 12, color: '#888' },
  value: { fontSize: 14, marginBottom: 10 },
  button: { marginTop: 'auto', backgroundColor: '#16A34A', padding: 16, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: '#FFF', fontWeight: '700' },
});