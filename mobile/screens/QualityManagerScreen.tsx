import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function QualityManagerScreen({ route, navigation }: any) {
  const { user, token } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState({ qualityTechs: 0 });
  const [alertStats, setAlertStats] = useState({ totalAlerts: 0, rejectedAlerts: 0, validatedAlerts: 0 });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [usersRes, alertsRes] = await Promise.all([
        axios.get(`${API_URL}/users/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/alerts`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const alertsList = alertsRes.data || [];
      const rejectedAlerts = alertsList.filter((alert: any) => alert.statut === 'REJECTED').length;
      const validatedAlerts = alertsList.filter((alert: any) => alert.statut === 'CLOSED').length;

      setUserStats({ qualityTechs: usersRes.data.qualityTechs });
      setAlertStats({
        totalAlerts: alertsList.length,
        rejectedAlerts,
        validatedAlerts,
      });
    } catch (error) {
      console.error('Error loading quality manager stats', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Quality Manager</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color="#1E3A5F" style={{ marginTop: 40 }} />
        ) : (
          <>
            <View style={styles.statsRow}>
              <View style={styles.card}>
                <Text style={styles.number}>{userStats.qualityTechs}</Text>
                <Text style={styles.label}>Quality Techs</Text>
              </View>
              <View style={styles.card}>
                <Text style={styles.number}>{alertStats.totalAlerts}</Text>
                <Text style={styles.label}>Total Alerts</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.card}>
                <Text style={styles.number}>{alertStats.validatedAlerts}</Text>
                <Text style={styles.label}>Validated Alerts</Text>
              </View>
              <View style={styles.card}>
                <Text style={styles.number}>{alertStats.rejectedAlerts}</Text>
                <Text style={styles.label}>Rejected Alerts</Text>
              </View>
            </View>

            <Text style={styles.section}>Management Tools</Text>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate('MaintenanceAlertsScreen', { token })}
            >
              <Text style={styles.menuTitle}>Alerts History</Text>
              <Text style={styles.menuDesc}>View all alerts with filters</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate('ManageUsers', { token, user })}
            >
              <Text style={styles.menuTitle}>Manage Quality Technicians</Text>
              <Text style={styles.menuDesc}>Create and update quality team accounts</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 16,
  },
  backText: {
    color: '#1E3A5F',
    fontWeight: '700',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    padding: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    width: '48%',
    elevation: 2,
  },
  number: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E3A5F',
  },
  label: {
    fontSize: 12,
    color: '#777',
    marginTop: 6,
  },
  section: {
    marginTop: 20,
    marginBottom: 10,
    fontSize: 14,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  menuItem: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
  },
  menuTitle: {
    fontWeight: '600',
    fontSize: 14,
  },
  menuDesc: {
    fontSize: 12,
    color: '#777',
    marginTop: 4,
  },
});
