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
const API_URL = 'http://10.245.23.9:3000';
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
        <Text style={styles.title}>Manager Maintenance</Text>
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
          onPress={() => navigation.navigate('MaintenanceAlertsScreen')}
        >
          <Text style={styles.menuTitle}>Alerts Management</Text>
          <Text style={styles.menuDesc}>Assign & manage alerts</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate('MachinesScreen')}
        >
          <Text style={styles.menuTitle}>Machines</Text>
          <Text style={styles.menuDesc}>View all machines</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate('TechniciansScreen')}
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
      paddingTop: Platform.OS === 'ios' ? 50 : 40,
      paddingBottom: 20,
      paddingHorizontal: 20,
      backgroundColor: '#FFF'
    },
  
    title: {
      fontSize: 20,
      fontWeight: '700'
    },
  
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