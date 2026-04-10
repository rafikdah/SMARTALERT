import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Platform, RefreshControl,
} from 'react-native';
import axios from 'axios';

const API_URL = 'http://10.245.23.9:3000';

export default function MaintenanceTechScreen({ route, navigation }: any) {
  const { user, token } = route.params;

  const [alerts, setAlerts]       = useState<any[]>([]);
  const [myTasks, setMyTasks]     = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accepting, setAccepting] = useState<number | null>(null);
  
  useEffect(() => {
    fetchAlerts();
    // Refresh automatique toutes les 30 secondes
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAlerts = async () => {
    try {
      const [newAlerts, inProgress] = await Promise.all([
        axios.get(`${API_URL}/alerts?statut=NEW`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_URL}/alerts?statut=ACCEPTED`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
      ]);
      setAlerts(newAlerts.data);
      setMyTasks(inProgress.data.filter((a: any) => a.accepteurId === user.id));
    } catch (error) {
      Alert.alert('Error', 'Cannot load alerts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleAccept = async (alerte: any) => {
    setAccepting(alerte.id);
  
    try {
      await axios.post(
        `${API_URL}/alerts/${alerte.id}/accept`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
  
      // 🚀 Navigation directe après accept
      navigation.navigate('AlertDetail', {
        alerte,
        token,
        user,
      });
  
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to accept');
    } finally {
      setAccepting(null);
    }
  };

  const formatTime = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours   = Math.floor(minutes / 60);
    if (hours > 0) return `about ${hours} hour${hours > 1 ? 's' : ''} ago`;
    if (minutes > 0) return `about ${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    return 'just now';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={styles.loadingText}>Loading alerts...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* ── HEADER ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Text style={styles.headerIconText}>🔧</Text>
          </View>
          <Text style={styles.headerTitle}>Maintenance Alerts</Text>
        </View>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => navigation.replace('Login')}
        >
          <Text style={styles.logoutText}>⎋</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchAlerts(); }}
            colors={['#1E3A5F']}
          />
        }
      >

        {/* ── STATS CARDS ── */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{alerts.length}</Text>
            <View style={styles.statBottom}>
              <Text style={styles.statLabel}>New Alerts</Text>
              <Text style={styles.statIcon}>⚠️</Text>
            </View>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{myTasks.length}</Text>
            <View style={styles.statBottom}>
              <Text style={styles.statLabel}>My Tasks</Text>
              <Text style={styles.statIcon}>🔑</Text>
            </View>
          </View>
        </View>

        {/* ── ACTIVE ALERTS ── */}
        <Text style={styles.sectionTitle}>Active Alerts</Text>

        {alerts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyText}>No new alerts</Text>
            <Text style={styles.emptySubtext}>Pull down to refresh</Text>
          </View>
        ) : (
          alerts.map((alerte) => (
            <View key={alerte.id} style={styles.alertCard}>

              {/* Alert Header */}
              <View style={styles.alertCardHeader}>
                <View style={styles.alertIdRow}>
                  <Text style={styles.alertId}>
                    ALT{String(alerte.id).padStart(3, '0')}
                  </Text>
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingText}>Pending</Text>
                  </View>
                </View>
                <Text style={styles.arrowIcon}>›</Text>
              </View>

              {/* Machine */}
              <Text style={styles.machineName}>
                {alerte.machine?.nom || 'Unknown Machine'}
              </Text>

              {/* Description */}
              <Text style={styles.alertDescription} numberOfLines={2}>
                {alerte.description}
              </Text>

              {/* Footer */}
              <View style={styles.alertCardFooter}>
                <Text style={styles.alertTime}>
                  ⏱ {formatTime(alerte.horodatageCreation)}
                </Text>
                <Text style={styles.alertCreator}>
                  By: {alerte.createur?.nom} {alerte.createur?.prenom}
                </Text>
              </View>

              {/* Accept Button */}
              <TouchableOpacity
                style={[
                  styles.acceptButton,
                  accepting === alerte.id && styles.acceptButtonDisabled
                ]}
                onPress={() => handleAccept(alerte)}
                disabled={accepting === alerte.id}
                activeOpacity={0.8}
              >
                {accepting === alerte.id ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <Text style={styles.acceptButtonIcon}>✓</Text>
                    <Text style={styles.acceptButtonText}>Accept Alert</Text>
                  </>
                )}
              </TouchableOpacity>

            </View>
          ))
        )}

        {/* ── MY TASKS ── */}
        {myTasks.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>My Tasks</Text>
            {myTasks.map((alerte) => (
              <TouchableOpacity
                key={alerte.id}
                style={styles.taskCard}
                onPress={() => navigation.navigate('AlertDetail', { alerte, token, user })}
                activeOpacity={0.8}
              >
                <View style={styles.taskCardLeft}>
                  <Text style={styles.taskId}>
                    ALT{String(alerte.id).padStart(3, '0')}
                  </Text>
                  <Text style={styles.taskMachine}>
                    {alerte.machine?.nom}
                  </Text>
                  <Text style={styles.taskStatus}>{alerte.statut}</Text>
                </View>
                <Text style={styles.arrowIcon}>›</Text>
              </TouchableOpacity>
            ))}
          </>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#F2F4F7' },
  loadingContainer:   { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2F4F7' },
  loadingText:        { marginTop: 12, color: '#888888', fontSize: 14 },

  // Header
  header:             { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 50 : 40, paddingBottom: 16, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#EEEEEE' },
  headerLeft:         { flexDirection: 'row', alignItems: 'center' },
  headerIcon:         { width: 32, height: 32, borderRadius: 8, backgroundColor: '#1E3A5F', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  headerIconText:     { fontSize: 16 },
  headerTitle:        { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
  logoutBtn:          { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F0F4FA', alignItems: 'center', justifyContent: 'center' },
  logoutText:         { fontSize: 18, color: '#1E3A5F' },

  // Scroll
  scrollContent:      { padding: 20, paddingBottom: 40 },

  // Stats
  statsRow:           { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard:           { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, elevation: 2 },
  statNumber:         { fontSize: 32, fontWeight: '700', color: '#1E3A5F', marginBottom: 8 },
  statBottom:         { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statLabel:          { fontSize: 13, color: '#888888' },
  statIcon:           { fontSize: 20 },

  // Section title
  sectionTitle:       { fontSize: 15, fontWeight: '700', color: '#1A1A1A', marginBottom: 12 },

  // Empty state
  emptyCard:          { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 32, alignItems: 'center', elevation: 1 },
  emptyIcon:          { fontSize: 36, marginBottom: 8 },
  emptyText:          { fontSize: 16, fontWeight: '600', color: '#333333', marginBottom: 4 },
  emptySubtext:       { fontSize: 13, color: '#AAAAAA' },

  // Alert Card
  alertCard:          { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2 },
  alertCardHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  alertIdRow:         { flexDirection: 'row', alignItems: 'center', gap: 8 },
  alertId:            { fontSize: 14, fontWeight: '700', color: '#1E3A5F' },
  pendingBadge:       { backgroundColor: '#FFF8E0', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1, borderColor: '#FFD700' },
  pendingText:        { fontSize: 11, fontWeight: '600', color: '#B8860B' },
  arrowIcon:          { fontSize: 20, color: '#CCCCCC' },
  machineName:        { fontSize: 13, fontWeight: '600', color: '#444444', marginBottom: 6 },
  alertDescription:   { fontSize: 13, color: '#666666', lineHeight: 20, marginBottom: 10 },
  alertCardFooter:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  alertTime:          { fontSize: 11, color: '#AAAAAA' },
  alertCreator:       { fontSize: 11, color: '#AAAAAA' },

  // Accept Button
  acceptButton:       { height: 44, backgroundColor: '#2563EB', borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  acceptButtonDisabled:{ backgroundColor: '#CCCCCC' },
  acceptButtonIcon:   { fontSize: 16, color: '#FFFFFF', fontWeight: '700' },
  acceptButtonText:   { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },

  // Task Card
  taskCard:           { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginBottom: 12, elevation: 2, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  taskCardLeft:       { flex: 1 },
  taskId:             { fontSize: 14, fontWeight: '700', color: '#1E3A5F', marginBottom: 4 },
  taskMachine:        { fontSize: 13, color: '#444444', marginBottom: 4 },
  taskStatus:         { fontSize: 12, color: '#888888' },
});