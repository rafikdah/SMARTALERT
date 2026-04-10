import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator } from 'react-native';
import axios from 'axios';

const API_URL = 'http://10.245.23.9:3000';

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
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Intervention Details</Text>
      <Text style={styles.subtitle}>Complete all required fields</Text>

      {/* 🔥 TIMER UI */}
      <View style={styles.timerCard}>
        <Text style={styles.timerLabel}>Intervention Timer</Text>
        <Text style={styles.timer}>{formatTime(seconds)}</Text>
        <Text style={styles.timerSub}>Time elapsed</Text>
      </View>

      {/* Description */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Description de la panne *</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Décrivez la panne observée..."
          multiline
          value={descriptionPanne}
          onChangeText={setDescriptionPanne}
        />
        <Text style={styles.charCount}>{descriptionPanne.length} characters</Text>
      </View>

      {/* Cause racine */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Cause racine *</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Décrivez la cause racine de la panne..."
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
          placeholder="Décrivez la solution appliquée..."
          multiline
          value={solution}
          onChangeText={setSolution}
        />
        <Text style={styles.charCount}>{solution.length} characters</Text>
      </View>

      {/* Pièces utilisées */}
      <View style={styles.formGroup}>
        <Text style={styles.label}>Pièces utilisées</Text>
        <TextInput
          style={styles.textArea}
          placeholder="Liste des pièces utilisées..."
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
      <Text style={styles.buttonText}>Demander validation</Text>
    )}
  </TouchableOpacity>
)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 50, backgroundColor: '#F2F4F7' },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 12, color: '#888', marginBottom: 16 },

  // 🔥 TIMER STYLE (comme ton image)
  timerCard: {
    backgroundColor: '#EDE0D4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  timerLabel: { fontSize: 12, color: '#8B5E3C' },
  timer: { fontSize: 26, fontWeight: 'bold', color: '#8B0000', marginVertical: 5 },
  timerSub: { fontSize: 11, color: '#C0392B' },

  formGroup: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  textArea: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#E0E0E0', padding: 12, minHeight: 80, textAlignVertical: 'top' },
  charCount: { fontSize: 10, color: '#AAA', marginTop: 4, textAlign: 'right' },

  button: { backgroundColor: '#16A34A', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 20 },
  buttonDisabled: { backgroundColor: '#A5D6A7' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});