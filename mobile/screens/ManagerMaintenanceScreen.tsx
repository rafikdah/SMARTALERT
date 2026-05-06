import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform
} from 'react-native';
import { useState,useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config/api';
export default function ManagerMaintenanceScreen({ route, navigation }: any) {
  const { user, token } = route.params;
  const [userStats, setUserStats] = useState({
    maintenanceTechs: 0,
    qualityTechs: 0,
  });
  
  const [alertStats, setAlertStats] = useState({
    totalPending: 0,
    inProgress: 0,
  });
  const [machinesStats, setMachinesStats] = useState({
    total: 0,
  });
  useEffect(() => {
    fetchStats();
  }, []);
  
  const fetchStats = async () => {
    try {
      const [usersRes, alertsRes, machinesRes] = await Promise.all([
        axios.get(`${API_URL}/users/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/alerts/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/machines/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      setUserStats({
        maintenanceTechs: usersRes.data.maintenanceTechs,
        qualityTechs: usersRes.data.qualityTechs,
      });

      setAlertStats({
        totalPending: alertsRes.data.totalPending,
        inProgress: alertsRes.data.inProgress,
      });

      setMachinesStats({
        total: machinesRes.data.total,
      });

    } catch (error) {
      console.error(error);
    }
  };
  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Text style={styles.headerIconText}>🔧</Text>
          </View>
          <View>
            <Text style={styles.title}>Maintenance Manager</Text>
            <Text style={styles.subtitle}>{user.prenom} {user.nom}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => navigation.replace('Login')}>
          <Text style={styles.logoutText}>⏻</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>

        {/* STATS */}
        <View style={styles.statsRow}>
          <View style={styles.card}>
          <Text style={styles.number}>{alertStats.totalPending}</Text>
          <Text style={styles.label}>Pending Alerts</Text>
          </View>

          <View style={styles.card}>
          <Text style={styles.number}>{alertStats.inProgress}</Text>
          <Text style={styles.label}>In Progress</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.card}>
            <Text style={styles.number}>{userStats.maintenanceTechs}</Text>
            <Text style={styles.label}>Technicians</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.number}>{machinesStats.total}</Text>
            <Text style={styles.label}>Machines</Text>
          </View>
        </View>

        {/* ACTIONS */}
        <Text style={styles.section}>Maintenance Tools</Text>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate('MaintenanceAlertsScreen', { token })}
        >
          <Text style={styles.menuTitle}>Alerts Management</Text>
          <Text style={styles.menuDesc}>Assign & manage alerts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate('MachinesScreen', { token })}
        >
          <Text style={styles.menuTitle}>Machines</Text>
          <Text style={styles.menuDesc}>View all machines</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate('ManageUsers', { token, user })}
        >
          <Text style={styles.menuTitle}>Technicians</Text>
          <Text style={styles.menuDesc}>Manage maintenance team</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F2F4F7' },
  
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: Platform.OS === 'ios' ? 50 : 40,
      paddingBottom: 16,
      paddingHorizontal: 20,
      backgroundColor: '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: '#EEEEEE',
    },
    headerLeft:     { flexDirection: 'row', alignItems: 'center' },
    headerIcon:     { width: 36, height: 36, borderRadius: 9, backgroundColor: '#1E3A5F', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    headerIconText: { fontSize: 18 },
    title:          { fontSize: 18, fontWeight: '700', color: '#1A1A1A' },
    subtitle:       { fontSize: 12, color: '#888888', marginTop: 2 },
    logoutBtn:      { width: 36, height: 36, borderRadius: 8, backgroundColor: '#F0F4FA', alignItems: 'center', justifyContent: 'center' },
    logoutText:     { fontSize: 18, color: '#1E3A5F' },
  
    content: {
      padding: 20
    },
  
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 12
    },
  
    card: {
      backgroundColor: '#FFF',
      borderRadius: 12,
      padding: 20,
      width: '48%',
      elevation: 2
    },
  
    number: {
      fontSize: 20,
      fontWeight: '700',
      color: '#1E3A5F'
    },
  
    label: {
      fontSize: 12,
      color: '#777',
      marginTop: 5
    },
  
    section: {
      marginTop: 20,
      marginBottom: 10,
      fontWeight: '700'
    },
  
    menuItem: {
      backgroundColor: '#FFF',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      elevation: 1
    },
  
    menuTitle: {
      fontWeight: '600',
      fontSize: 14
    },
  
    menuDesc: {
      fontSize: 12,
      color: '#777'
    }
  });