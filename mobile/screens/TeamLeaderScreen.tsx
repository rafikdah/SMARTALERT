import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Platform, ActivityIndicator, ScrollView,
  FlatList, RefreshControl, Alert,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function TeamLeaderScreen({ route, navigation }: any) {
  const { user, token } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [alerts, setAlerts] = useState<any[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    validated: 0,
    rejected: 0,
  });
  

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await axios.get(`${API_URL}/alerts`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const allAlerts = response.data || [];

      /**
       * 🔥 LOGIQUE TEAM LEADER:
       * - même département
       * - + sécurité: creator OU machine dept
       */
      
      const deptAlerts = allAlerts.filter((a: any) =>
          a.shift === user.shift &&
          a.departementId === user.departementId
      );

      setAlerts(deptAlerts);

      setStats({
        total: deptAlerts.length,
        pending: deptAlerts.filter((a: any) => a.statut === 'NEW').length,
        inProgress: deptAlerts.filter((a: any) => a.statut === 'IN_PROGRESS').length,
        validated: deptAlerts.filter((a: any) => a.statut === 'CLOSED').length,
        rejected: deptAlerts.filter((a: any) => a.statut === 'REJECTED').length,
      });

    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Cannot load alerts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'NEW': return { bg: '#FFF3CD', text: '#856404' };
      case 'ACCEPTED': return { bg: '#D1ECF1', text: '#0C5460' };
      case 'IN_PROGRESS': return { bg: '#CCE5FF', text: '#004085' };
      case 'AWAITING_VALIDATION': return { bg: '#E2D9F3', text: '#4A235A' };
      case 'BEING_VALIDATED': return { bg: '#FDE8D8', text: '#7D3C08' };
      case 'CLOSED': return { bg: '#D4EDDA', text: '#155724' };
      case 'REJECTED': return { bg: '#F8D7DA', text: '#721C24' };
      default: return { bg: '#E2E3E5', text: '#383D41' };
    }
  };

  const formatTime = (dateStr: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderAlert = ({ item }: { item: any }) => {
    const statusStyle = getStatusStyle(item.statut);

    return (
      <View style={styles.alertCard}>
        <View style={styles.alertHeader}>
          <Text style={styles.alertId}>
            ALT{String(item.id).padStart(3, '0')}
          </Text>

          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {item.statut}
            </Text>
          </View>
        </View>

        <Text style={styles.alertDescription} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.alertMeta}>
          <Text style={styles.alertMetaText}>
            🏭 {item.machine?.nom || 'N/A'}
          </Text>
          <Text style={styles.alertMetaText}>
            👤 {item.createur?.nom} {item.createur?.prenom}
          </Text>
        </View>

        <Text style={styles.alertDate}>
          📅 {formatTime(item.horodatageCreation)}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Text style={styles.headerIconText}>👥</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>Team Leader</Text>
            <Text style={styles.headerSubtitle}>
              {user?.nom} {user?.prenom}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => navigation.replace('Login')}
        >
          <Text style={styles.logoutText}>⎋</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#1E3A5F']}
          />
        }
      >

        {/* STATS */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#856404' }]}>
              {stats.pending}
            </Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#004085' }]}>
              {stats.inProgress}
            </Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#155724' }]}>
              {stats.validated}
            </Text>
            <Text style={styles.statLabel}>Closed</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#721C24' }]}>
              {stats.rejected}
            </Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {stats.total ? Math.round((stats.validated / stats.total) * 100) : 0}%
            </Text>
            <Text style={styles.statLabel}>Success</Text>
          </View>
        </View>

        {/* ACTION */}
        <Text style={styles.sectionTitle}>Management</Text>

        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate('ManageUsers', { token, user })}
        >
          <View style={styles.menuItemLeft}>
            <Text style={styles.menuItemIcon}>👤</Text>
            <View>
              <Text style={styles.menuItemTitle}>Manage Operators</Text>
              <Text style={styles.menuItemDesc}>
                Create and update operator accounts
              </Text>
            </View>
          </View>
          <Text style={styles.menuItemArrow}>›</Text>
        </TouchableOpacity>

        {/* ALERTS */}
        <Text style={styles.sectionTitle}>Department Alerts</Text>

        {alerts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyText}>No alerts in your department</Text>
            <Text style={styles.emptySubtext}>Pull down to refresh</Text>
          </View>
        ) : (
          <FlatList
            data={alerts}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderAlert}
            scrollEnabled={false}
          />
        )}

      </ScrollView>
    </View>
  );
}

/* ================= STYLE = SAME UI ================= */

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F7' },

  loadingContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center'
  },
  loadingText: { marginTop: 10, color: '#888' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 50 : 40,
    padding: 20,
    backgroundColor: '#FFF'
  },

  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  headerIcon: {
    width: 40, height: 40, borderRadius: 10,
    backgroundColor: '#1E3A5F',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 10
  },
  headerIconText: { fontSize: 18 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  headerSubtitle: { fontSize: 12, color: '#888' },

  logoutBtn: {
    width: 36, height: 36,
    backgroundColor: '#F0F4FA',
    justifyContent: 'center', alignItems: 'center',
    borderRadius: 8
  },
  logoutText: { fontSize: 18, color: '#1E3A5F' },

  content: { padding: 20 },

  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  statCard: {
    flex: 1, backgroundColor: '#FFF',
    padding: 14, borderRadius: 12,
    alignItems: 'center'
  },
  statNumber: { fontSize: 22, fontWeight: '700', color: '#1E3A5F' },
  statLabel: { fontSize: 11, color: '#888' },

  sectionTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontWeight: '700',
    fontSize: 15
  },

  menuItem: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  menuItemLeft: { flexDirection: 'row', alignItems: 'center' },
  menuItemIcon: { fontSize: 22, marginRight: 10 },
  menuItemTitle: { fontWeight: '600' },
  menuItemDesc: { fontSize: 12, color: '#888' },
  menuItemArrow: { fontSize: 20, color: '#CCC' },

  alertCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10
  },
  alertHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  alertId: { fontWeight: '700', color: '#1E3A5F' },

  statusBadge: { padding: 5, borderRadius: 6 },
  statusText: { fontSize: 11, fontWeight: '600' },

  alertDescription: { marginVertical: 6 },
  alertMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  alertMetaText: { fontSize: 12, color: '#888' },
  alertDate: { fontSize: 11, color: '#AAA' },

  emptyCard: {
    backgroundColor: '#FFF',
    padding: 30,
    alignItems: 'center',
    borderRadius: 12
  },
  emptyIcon: { fontSize: 30 },
  emptyText: { fontWeight: '600' },
  emptySubtext: { fontSize: 12, color: '#999' },
});