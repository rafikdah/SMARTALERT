import React from 'react';
import axios from 'axios';
import { Alert, View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { API_URL } from '../config/api';

export default function AlertDetailScreen({ route, navigation }: any) {
  const { alerte, token, showStartButton = true } = route.params || {};

  const handleRequestValidation = async () => {
    try {
      await axios.post(
        `${API_URL}/alerts/${alerte.id}/request-validation`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      Alert.alert('Success', 'Validation requested successfully');
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Error');
    }
  };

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

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1)
      .toString()
      .padStart(2, '0')}/${date.getFullYear()}`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Alert Detail</Text>
          <Text style={styles.headerSubtitle}>ALT{String(alerte.id).padStart(3, '0')}</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.section}>Alert Information</Text>
          <DetailRow label="Machine" value={alerte.machine?.nom} />
          <DetailRow label="Created By" value={`${alerte.createur?.nom} ${alerte.createur?.prenom}`} />
          <DetailRow label="Issue Description" value={alerte.description} isMultiline />
        </View>

        {alerte.intervention ? (
          <View style={styles.card}>
            <Text style={styles.section}>Intervention Details</Text>
            <DetailRow label="Started" value={formatDate(alerte.intervention.heureDebut)} />
            <DetailRow label="Finished" value={formatDate(alerte.intervention.heureFin)} />
            <DetailRow label="Duration" value={alerte.intervention.dureeMinutes ? `${alerte.intervention.dureeMinutes} min` : 'N/A'} />
            <DetailRow label="Fault" value={alerte.intervention.descriptionPanne || 'N/A'} isMultiline />
            <DetailRow label="Root Cause" value={alerte.intervention.causeRacine || 'N/A'} isMultiline />
            <DetailRow label="Solution" value={alerte.intervention.solution || 'N/A'} isMultiline />
            <DetailRow label="Parts" value={alerte.intervention.piecesUtilisees || 'N/A'} isMultiline />
          </View>
        ) : null}

        {showStartButton && alerte.statut === 'ACCEPTED' ? (
          <TouchableOpacity style={styles.button} onPress={handleStart}>
            <Text style={styles.buttonText}>▶ Begin Intervention</Text>
          </TouchableOpacity>
        ) : null}

        {alerte.statut === 'IN_PROGRESS' && alerte.intervention ? (
          <TouchableOpacity style={styles.button} onPress={handleRequestValidation}>
            <Text style={styles.buttonText}>📋 Request Validation</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

function DetailRow({ label, value, isMultiline }: { label: string; value: string; isMultiline?: boolean }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, isMultiline && styles.multiline]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#F2F4F7' },
  header:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 50 : 40, paddingBottom: 16, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#EEEEEE' },
  backBtn:        { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F0F4FA', alignItems: 'center', justifyContent: 'center' },
  backBtnText:    { fontSize: 24, color: '#1E3A5F', lineHeight: 28 },
  headerCenter:   { alignItems: 'center' },
  headerTitle:    { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  headerSubtitle: { fontSize: 12, color: '#888888', marginTop: 2 },
  scrollContent:  { padding: 20, paddingBottom: 40 },
  card:           { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
  section:        { fontSize: 14, fontWeight: '700', color: '#1A1A1A', marginBottom: 12 },
  detailRow:      { marginBottom: 12 },
  label:          { fontSize: 12, color: '#888888', marginBottom: 4 },
  value:          { fontSize: 14, color: '#333333', lineHeight: 20 },
  multiline:      { minHeight: 20 },
  button:         { height: 52, backgroundColor: '#16A34A', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 8, elevation: 3 },
  buttonText:     { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});