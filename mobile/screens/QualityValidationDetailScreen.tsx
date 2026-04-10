import React from 'react';
import axios from 'axios';
import { Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const API_URL = 'http://10.245.23.9:3000';

export default function QualityValidationDetailScreen({ route, navigation }: any) {
  const { alerte, token } = route.params;

  // ── Valider l'alerte ──
  const handleValidate = async () => {
    try {
      const response = await axios.post(
        `${API_URL}/alerts/${alerte.id}/validate`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert('Success', 'Alert validated successfully');
      navigation.goBack(); // Retour à la liste QT
    } catch (error: any) {
      console.log(error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed to validate');
    }
  };

  // ── Rejeter l'alerte ──
  const handleReject = async () => {
    try {
      const response = await axios.post(
        `${API_URL}/alerts/${alerte.id}/reject`,
        {}, // ou passer un dto si nécessaire
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert('Success', 'Alert rejected successfully');
      navigation.goBack(); // Retour à la liste QT
    } catch (error: any) {
      console.log(error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed to reject');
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

      <View style={styles.buttonsRow}>
        <TouchableOpacity style={[styles.button, styles.validateButton]} onPress={handleValidate}>
          <Text style={styles.buttonText}>✔ Validate</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.button, styles.rejectButton]} onPress={handleReject}>
          <Text style={styles.buttonText}>✖ Reject</Text>
        </TouchableOpacity>
      </View>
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
  buttonsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 'auto' },
  button: { flex: 1, padding: 16, borderRadius: 10, alignItems: 'center', marginHorizontal: 5 },
  validateButton: { backgroundColor: '#16A34A' },
  rejectButton: { backgroundColor: '#DC2626' },
  buttonText: { color: '#FFF', fontWeight: '700' },
});