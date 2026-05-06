import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function InterventionDetailsScreen({ route, navigation }: any) {
  const { alerte, token } = route.params;

  const [descriptionPanne, setDescriptionPanne] = useState('');
  const [causeRacine, setCauseRacine] = useState('');
  const [solution, setSolution] = useState('');
  const [piecesUtilisees, setPiecesUtilisees] = useState('');
  const [loading, setLoading] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  // 🔥 TIMER
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const formatTime = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const secs = sec % 60;

    return `${hrs.toString().padStart(2, '0')}:${mins
      .toString()
      .padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFinish = async () => {
    if (!descriptionPanne || !causeRacine || !solution) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }
  
    setLoading(true);
    try {
      await axios.put(
        `${API_URL}/alerts/${alerte.id}/details`,
        {
          descriptionPanne,
          causeRacine,
          solution,
          piecesUtilisees,
          dureeMinutes: seconds,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
  
      // ✅ ICI
      setIsFinished(true);
  
      Alert.alert('Success', 'Intervention saved!');
    } catch (error: any) {
      console.log(error.response?.data);
      Alert.alert('Error', error.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };
  const handleRequestValidation = async () => {
    setLoading(true);
    try {
      await axios.post(
        `${API_URL}/alerts/${alerte.id}/request-validation`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
  
      Alert.alert('Success', 'Validation requested!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Intervention</Text>
          <Text style={styles.headerSubtitle}>ALT{String(alerte.id).padStart(3, '0')}</Text>
        </View>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Timer */}
        <View style={styles.timerCard}>
          <Text style={styles.timerLabel}>Intervention Timer</Text>
          <Text style={styles.timer}>{formatTime(seconds)}</Text>
          <Text style={styles.timerSub}>Time elapsed</Text>
        </View>

      {/* Description */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Fault Description *</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Describe the observed fault..."
          multiline
          value={descriptionPanne}
          onChangeText={setDescriptionPanne}
        />
        <Text style={styles.charCount}>{descriptionPanne.length} characters</Text>
      </View>

      {/* Cause racine */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Root Cause *</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Describe the root cause of the fault..."
          multiline
          value={causeRacine}
          onChangeText={setCauseRacine}
        />
        <Text style={styles.charCount}>{causeRacine.length} characters</Text>
      </View>

      {/* Solution */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Solution *</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Describe the solution applied..."
          multiline
          value={solution}
          onChangeText={setSolution}
        />
        <Text style={styles.charCount}>{solution.length} characters</Text>
      </View>

      {/* Pièces utilisées */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Parts Used</Text>
        <TextInput
          style={styles.textArea}
          placeholder="List the parts used..."
          multiline
          value={piecesUtilisees}
          onChangeText={setPiecesUtilisees}
        />
        <Text style={styles.charCount}>{piecesUtilisees.length} characters</Text>
      </View>

      {!isFinished ? (
  <TouchableOpacity
    style={[styles.button, loading && styles.buttonDisabled]}
    onPress={handleFinish}
    disabled={loading}
  >
    {loading ? (
      <ActivityIndicator color="#fff" />
    ) : (
      <Text style={styles.buttonText}>Finish Intervention</Text>
    )}
  </TouchableOpacity>
) : (
  <TouchableOpacity
    style={[styles.button, { backgroundColor: '#2563EB' }]}
    onPress={handleRequestValidation}
    disabled={loading}
  >
    {loading ? (
      <ActivityIndicator color="#fff" />
    ) : (
      <Text style={styles.buttonText}>Request Validation</Text>
    )}
  </TouchableOpacity>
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
  scrollContent:  { padding: 20, paddingBottom: 50 },
  timerCard:      { backgroundColor: '#1E3A5F', padding: 20, borderRadius: 12, alignItems: 'center', marginBottom: 20, elevation: 3 },
  timerLabel:     { fontSize: 12, color: '#B0C4DE', marginBottom: 4 },
  timer:          { fontSize: 34, fontWeight: 'bold', color: '#FFFFFF', marginVertical: 4 },
  timerSub:       { fontSize: 11, color: '#B0C4DE' },
  formGroup:      { marginBottom: 16 },
  label:          { fontSize: 13, fontWeight: '600', color: '#333333', marginBottom: 6 },
  textArea:       { backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#E0E0E0', padding: 12, minHeight: 80, textAlignVertical: 'top', fontSize: 14, color: '#1A1A1A' },
  charCount:      { fontSize: 10, color: '#AAAAAA', marginTop: 4, textAlign: 'right' },
  button:         { height: 52, backgroundColor: '#16A34A', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 8, elevation: 3 },
  buttonDisabled: { backgroundColor: '#A5D6A7' },
  buttonText:     { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});