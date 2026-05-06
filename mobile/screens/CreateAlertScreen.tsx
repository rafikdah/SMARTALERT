import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator,
  Alert, Platform,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function CreateAlertScreen({ route, navigation }: any) {
  const { user, token } = route.params;

  const [machines, setMachines]       = useState<any[]>([]);
  const [selectedMachine, setSelectedMachine] = useState<any>(null);
  const [showMachineList, setShowMachineList] = useState(false);
  const [description, setDescription] = useState('');
  const [loading, setLoading]         = useState(false);
  const [loadingMachines, setLoadingMachines] = useState(true);

  // ── Charger les machines au démarrage ────────────────
  useEffect(() => {
    fetchMachines();
  }, []);

  const fetchMachines = async () => {
    try {
      const response = await axios.get(`${API_URL}/machines`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const allMachines = response.data || [];
      const filtered = user.departementId
        ? allMachines.filter((m: any) => m.departement?.id === user.departementId || m.departementId === user.departementId)
        : allMachines;
      setMachines(filtered);
    } catch (error) {
      Alert.alert('Error', 'Cannot load machines');
    } finally {
      setLoadingMachines(false);
    }
  };

  // ── Créer l'alerte ────────────────────────────────────
  const handleSendAlert = async () => {
    if (!selectedMachine) {
      Alert.alert('Error', 'Please select a machine');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Error', 'Please describe the issue');
      return;
    }

    setLoading(true);
    try {
      await axios.post(
        `${API_URL}/alerts`,
        {
          machineId: selectedMachine.id,
          description,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert(
        'Alert Sent!',
        'The maintenance team has been notified.',
        [{ text: 'OK', onPress: () => {
          setSelectedMachine(null);
          setDescription('');
        }}]
      );
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to send alert';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>

      {/* ── HEADER ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Create Alert</Text>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => navigation.replace('Login')}
        >
          <Text style={styles.logoutText}>⎋</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >

        {/* ── BANNER ── */}
        <View style={styles.banner}>
          <Text style={styles.bannerIcon}>⚠️</Text>
          <View>
            <Text style={styles.bannerTitle}>Report Machine Issue</Text>
            <Text style={styles.bannerSubtitle}>
              Fill in the details below to alert the maintenance team
            </Text>
          </View>
        </View>

        {/* ── MACHINE SELECTOR ── */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>
            Machine Number <Text style={styles.required}>*</Text>
          </Text>

          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowMachineList(!showMachineList)}
            activeOpacity={0.7}
          >
            <Text style={selectedMachine ? styles.selectorText : styles.selectorPlaceholder}>
              {selectedMachine ? selectedMachine.nom : 'Select machine'}
            </Text>
            <Text style={styles.selectorArrow}>
              {showMachineList ? '▲' : '▼'}
            </Text>
          </TouchableOpacity>

          {/* Machine Dropdown */}
          {showMachineList && (
            <View style={styles.dropdown}>
              {loadingMachines ? (
                <ActivityIndicator color="#1E3A5F" style={{ padding: 16 }} />
              ) : machines.length === 0 ? (
                <Text style={styles.dropdownEmpty}>No machines available</Text>
              ) : (
                machines.map((machine) => (
                  <TouchableOpacity
                    key={machine.id}
                    style={[
                      styles.dropdownItem,
                      selectedMachine?.id === machine.id && styles.dropdownItemSelected
                    ]}
                    onPress={() => {
                      setSelectedMachine(machine);
                      setShowMachineList(false);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{machine.nom}</Text>
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: machine.etat === 'RUNNING' ? '#E8F5EE' : '#FFF0F0' }
                    ]}>
                      <Text style={[
                        styles.statusText,
                        { color: machine.etat === 'RUNNING' ? '#1A6B3A' : '#8B1A1A' }
                      ]}>
                        {machine.etat}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          )}
        </View>

        {/* ── DESCRIPTION ── */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>
            Description of Issue <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            style={styles.textArea}
            placeholder="Describe the problem in detail..."
            placeholderTextColor="#AAAAAA"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{description.length} characters</Text>
        </View>

        {/* ── ADD IMAGE (optionnel) ── */}
        <View style={styles.formGroup}>
          <Text style={styles.label}>Add Image (Optional)</Text>
          <TouchableOpacity style={styles.imageBox} activeOpacity={0.7}>
            <Text style={styles.cameraIcon}>📷</Text>
            <Text style={styles.imageBoxText}>Tap to add photo</Text>
            <Text style={styles.imageBoxSubtext}>Add image (optional)</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* ── SEND BUTTON ── */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!selectedMachine || !description.trim()) && styles.sendButtonDisabled
          ]}
          onPress={handleSendAlert}
          disabled={loading || !selectedMachine || !description.trim()}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <>
              <Text style={styles.sendButtonIcon}>🔔</Text>
              <Text style={styles.sendButtonText}>Send Alert</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#F2F4F7' },

  // Header
  header:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 50 : 40, paddingBottom: 16, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#EEEEEE' },
  headerTitle:        { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  logoutBtn:          { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F0F4FA', alignItems: 'center', justifyContent: 'center' },
  logoutText:         { fontSize: 18, color: '#1E3A5F' },

  // Scroll
  scrollContent:      { padding: 20, paddingBottom: 100 },

  // Banner
  banner:             { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF8E8', borderRadius: 12, padding: 16, marginBottom: 24, borderWidth: 1, borderColor: '#FFE8A0' },
  bannerIcon:         { fontSize: 24, marginRight: 12 },
  bannerTitle:        { fontSize: 14, fontWeight: '700', color: '#B8860B', marginBottom: 2 },
  bannerSubtitle:     { fontSize: 12, color: '#B8860B' },

  // Form
  formGroup:          { marginBottom: 20 },
  label:              { fontSize: 13, fontWeight: '600', color: '#333333', marginBottom: 8 },
  required:           { color: '#E53935' },

  // Selector
  selector:           { height: 48, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectorText:       { fontSize: 14, color: '#1A1A1A' },
  selectorPlaceholder:{ fontSize: 14, color: '#AAAAAA' },
  selectorArrow:      { fontSize: 12, color: '#888888' },

  // Dropdown
  dropdown:           { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 10, marginTop: 4, overflow: 'hidden' },
  dropdownEmpty:      { padding: 16, color: '#888888', textAlign: 'center' },
  dropdownItem:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  dropdownItemSelected:{ backgroundColor: '#EBF5FB' },
  dropdownItemText:   { fontSize: 14, color: '#1A1A1A', fontWeight: '500' },
  statusBadge:        { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusText:         { fontSize: 11, fontWeight: '600' },

  // TextArea
  textArea:           { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 10, padding: 14, fontSize: 14, color: '#1A1A1A', minHeight: 120 },
  charCount:          { fontSize: 11, color: '#AAAAAA', marginTop: 4 },

  // Image box
  imageBox:           { height: 120, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 10, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  cameraIcon:         { fontSize: 28, marginBottom: 8 },
  imageBoxText:       { fontSize: 14, color: '#666666', fontWeight: '500' },
  imageBoxSubtext:    { fontSize: 12, color: '#AAAAAA', marginTop: 2 },

  // Footer
  footer:             { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: '#F2F4F7', borderTopWidth: 1, borderTopColor: '#EEEEEE' },
  sendButton:         { height: 52, backgroundColor: '#1E3A5F', borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', elevation: 4 },
  sendButtonDisabled: { backgroundColor: '#CCCCCC' },
  sendButtonIcon:     { fontSize: 18, marginRight: 8 },
  sendButtonText:     { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});