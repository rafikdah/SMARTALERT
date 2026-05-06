import React, { useState } from 'react';
import axios from 'axios';
import { Alert, View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { API_URL } from '../config/api';

export default function QualityValidationDetailScreen({ route, navigation }: any) {
  const { alerte, token } = route.params;
  const [rejectMotif, setRejectMotif] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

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
    if (!rejectMotif.trim()) {
      Alert.alert('Error', 'Please provide a reason for rejection');
      return;
    }
    try {
      const response = await axios.post(
        `${API_URL}/alerts/${alerte.id}/reject`,
        { motif: rejectMotif.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert('Success', 'Alert rejected successfully');
      navigation.goBack();
    } catch (error: any) {
      console.log(error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed to reject');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Quality Validation</Text>
          <Text style={styles.headerSubtitle}>ALT{String(alerte.id).padStart(3, '0')}</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.section}>Alert Information</Text>

          <View style={styles.detailRow}>
            <Text style={styles.label}>Machine</Text>
            <Text style={styles.value}>{alerte.machine?.nom}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Created By</Text>
            <Text style={styles.value}>{alerte.createur?.nom} {alerte.createur?.prenom}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.label}>Issue Description</Text>
            <Text style={styles.value}>{alerte.description}</Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={[styles.actionBtn, styles.validateBtn]} onPress={handleValidate}>
            <Text style={styles.actionBtnText}>✔ Validate</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionBtn, styles.rejectBtn]} onPress={() => setShowRejectInput(true)}>
            <Text style={styles.actionBtnText}>✖ Reject</Text>
          </TouchableOpacity>
        </View>

        {showRejectInput && (
          <View style={styles.card}>
            <Text style={styles.section}>Rejection Reason</Text>
            <TextInput
              style={styles.rejectInput}
              placeholder="Why is this alert being rejected?"
              placeholderTextColor="#AAAAAA"
              value={rejectMotif}
              onChangeText={setRejectMotif}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <TouchableOpacity style={[styles.actionBtn, styles.rejectBtn, { marginTop: 12 }]} onPress={handleReject}>
              <Text style={styles.actionBtnText}>Confirm Rejection</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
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
  actionsRow:     { flexDirection: 'row', gap: 12 },
  actionBtn:      { flex: 1, height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', elevation: 3 },
  validateBtn:    { backgroundColor: '#16A34A' },
  rejectBtn:      { backgroundColor: '#DC2626' },
  actionBtnText:  { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
  rejectInput:    { borderWidth: 1, borderColor: '#DDD', borderRadius: 8, padding: 12, fontSize: 14, color: '#333', minHeight: 80, backgroundColor: '#FAFAFA' },
});