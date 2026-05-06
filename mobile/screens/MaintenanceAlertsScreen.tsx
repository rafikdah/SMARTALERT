import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';
const STATUS_OPTIONS = [
  'ALL',
  'NEW',
  'ACCEPTED',
  'IN_PROGRESS',
  'AWAITING_VALIDATION',
  'BEING_VALIDATED',
  'CLOSED',
  'REJECTED',
];

export default function MaintenanceAlertsScreen({ navigation, route }: any) {
  const { token } = route.params || {};
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [alertsRes, departementsRes] = await Promise.all([
        axios.get(`${API_URL}/alerts`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get(`${API_URL}/settings/departements`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      setAlerts(alertsRes.data || []);
      setDepartments([
        { id: 0, nom: 'ALL' },
        ...(departementsRes.data || []),
      ]);
    } catch (error) {
      console.error('Error loading alerts', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAlerts = () => {
    return alerts.filter((alert) => {
      const alertDate = new Date(alert.horodatageCreation);
      const matchesDepartment =
        selectedDepartment === 'ALL' ||
        alert.machine?.departement?.nom === selectedDepartment;
      const matchesStatus =
        selectedStatus === 'ALL' || alert.statut === selectedStatus;
      const matchesFrom =
        !dateFrom || alertDate >= new Date(dateFrom + 'T00:00:00');
      const matchesTo = !dateTo || alertDate <= new Date(dateTo + 'T23:59:59');
      return matchesDepartment && matchesStatus && matchesFrom && matchesTo;
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1)
      .toString()
      .padStart(2, '0')}/${date.getFullYear()}`;
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'NEW':
        return [styles.badge, styles.statusNew];
      case 'ACCEPTED':
        return [styles.badge, styles.statusAccepted];
      case 'IN_PROGRESS':
        return [styles.badge, styles.statusInProgress];
      case 'AWAITING_VALIDATION':
      case 'BEING_VALIDATED':
        return [styles.badge, styles.statusAwaiting];
      case 'CLOSED':
        return [styles.badge, styles.statusClosed];
      case 'REJECTED':
        return [styles.badge, styles.statusRejected];
      default:
        return [styles.badge, styles.statusNew];
    }
  };

  const renderAlert = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.alertCard}
      onPress={() => navigation.navigate('AlertDetail', { alerte: item, token, showStartButton: false })}
    >
      <View style={styles.alertHeader}>
        <Text style={styles.alertTitle}>ALT{String(item.id).padStart(3, '0')}</Text>
        <View style={getStatusStyles(item.statut)}>
          <Text style={styles.badgeText}>{item.statut}</Text>
        </View>
      </View>
      <Text style={styles.alertMeta}>{item.machine?.nom || 'Unknown Machine'}</Text>
      <Text style={styles.alertMeta}>Department: {item.machine?.departement?.nom || 'N/A'}</Text>
      <Text style={styles.alertDescription} numberOfLines={2}>{item.description}</Text>
      <View style={styles.labelRow}>
        <Text style={styles.alertSmall}>Created: {formatDate(item.horodatageCreation)}</Text>
        <Text style={styles.alertSmall}>Creator: {item.createur?.nom || 'N/A'}</Text>
      </View>
    </TouchableOpacity>
  );

  const filteredAlerts = filterAlerts();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Alerts</Text>
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          style={styles.filterToggleButton}
          onPress={() => setShowFilters((current) => !current)}
        >
          <Text style={styles.filterToggleText}>
            {showFilters ? 'Hide filters' : 'Show filters'}
          </Text>
        </TouchableOpacity>

        {showFilters ? (
          <View style={styles.filtersSection}>
            <Text style={styles.sectionTitle}>Filters</Text>
            <View style={styles.filterRow}>
            {STATUS_OPTIONS.map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.filterButton,
                  selectedStatus === status && styles.filterButtonActive,
                ]}
                onPress={() => setSelectedStatus(status)}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    selectedStatus === status && styles.filterButtonTextActive,
                  ]}
                >
                  {status}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.filterLabel}>Department</Text>
          <View style={styles.filterRow}>
            {departments.map((department) => (
              <TouchableOpacity
                key={department.id}
                style={[
                  styles.filterButton,
                  selectedDepartment === department.nom && styles.filterButtonActive,
                ]}
                onPress={() => setSelectedDepartment(department.nom)}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    selectedDepartment === department.nom && styles.filterButtonTextActive,
                  ]}
                >
                  {department.nom}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.dateRow}>
            <TextInput
              value={dateFrom}
              onChangeText={setDateFrom}
              placeholder="From (YYYY-MM-DD)"
              style={styles.dateInput}
            />
            <TextInput
              value={dateTo}
              onChangeText={setDateTo}
              placeholder="To (YYYY-MM-DD)"
              style={styles.dateInput}
            />
          </View>
        </View>
      ) : null}

        {loading ? (
          <ActivityIndicator size="large" color="#1E3A5F" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={filteredAlerts}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderAlert}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={styles.emptyText}>No alerts match your filters.</Text>}
          />
        )}
      </View>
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
    flex: 1,
    padding: 20,
  },
  filterToggleButton: {
    backgroundColor: '#1E3A5F',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  filterToggleText: {
    color: '#FFF',
    fontWeight: '700',
  },
  filtersSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  filterButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: '#F2F4F7',
    marginRight: 8,
    marginBottom: 8,
  },
  filterButtonActive: {
    backgroundColor: '#1E3A5F',
  },
  filterButtonText: {
    fontSize: 12,
    color: '#1E3A5F',
    fontWeight: '600',
  },
  filterButtonTextActive: {
    color: '#FFF',
  },
  filterLabel: {
    fontSize: 12,
    color: '#777',
    fontWeight: '700',
    marginBottom: 8,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dateInput: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 12,
    flex: 1,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  list: {
    paddingBottom: 20,
  },
  alertCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
  statusNew: { backgroundColor: '#0EA5E9' },
  statusAccepted: { backgroundColor: '#2563EB' },
  statusInProgress: { backgroundColor: '#F59E0B' },
  statusAwaiting: { backgroundColor: '#8B5CF6' },
  statusClosed: { backgroundColor: '#10B981' },
  statusRejected: { backgroundColor: '#EF4444' },
  alertMeta: {
    fontSize: 12,
    color: '#777',
    marginBottom: 4,
  },
  alertDescription: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },
  alertSmall: {
    fontSize: 11,
    color: '#555',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    color: '#777',
  },
});