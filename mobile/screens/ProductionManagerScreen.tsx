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

export default function ProductionManagerScreen({ route, navigation }: any) {
  const { user, token } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [userStats, setUserStats] = useState({ teamLeaders: 0, operators: 0 });
  const [machineStats, setMachineStats] = useState({
    stopped: 0,
    inMaintenance: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const [usersRes, machinesRes] = await Promise.all([
        axios.get(`${API_URL}/users/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/machines/status`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      const machinesList = machinesRes.data || [];
      const stoppedCount = machinesList.filter((m: any) => m.etat === 'STOPPED').length;
      const maintenanceCount = machinesList.filter((m: any) => m.etat === 'IN_MAINTENANCE').length;

      setUserStats({
        teamLeaders: usersRes.data.teamLeaders || 0,
        operators: usersRes.data.operators || 0,
      });

      setMachineStats({
        stopped: stoppedCount,
        inMaintenance: maintenanceCount,
      });
    } catch (error) {
      console.error('Error loading production manager stats', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Production Manager</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color="#1E3A5F" style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* 🔥 STATS GRID (2x2 comme QualityManager) */}
            <View style={styles.statsRow}>
              <View style={styles.card}>
                <Text style={styles.number}>{machineStats.stopped}</Text>
                <Text style={styles.label}>Machines Stopped</Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.number}>{machineStats.inMaintenance}</Text>
                <Text style={styles.label}>In Maintenance</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.card}>
                <Text style={styles.number}>{userStats.teamLeaders}</Text>
                <Text style={styles.label}>Team Leaders</Text>
              </View>

              <View style={styles.card}>
                <Text style={styles.number}>{userStats.operators}</Text>
                <Text style={styles.label}>Operators</Text>
              </View>
            </View>

            {/* SECTION */}
            <Text style={styles.section}>Management Tools</Text>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate('MachinesScreen', { token })}
            >
              <Text style={styles.menuTitle}>Machines</Text>
              <Text style={styles.menuDesc}>View and manage all machines</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => navigation.navigate('ManageUsers', { token, user })}
            >
              <Text style={styles.menuTitle}>Manage Team Leaders</Text>
              <Text style={styles.menuDesc}>Create and update team leader accounts</Text>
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
    fontSize: 14,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1A1A',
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