import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from 'react-native';
import axios from 'axios';
import { API_URL } from '../config/api';

export default function PlantManagerScreen({ route, navigation }: any) {
  const { user, token } = route.params;

  const [activeTab, setActiveTab] = useState<'dashboard' | 'departments' | 'shifts'>('dashboard');

  // Stats
  const [userStats, setUserStats] = useState({
    maintenanceManagers: 0,
    qualityManagers: 0,
    productionManagers: 0,
    maintenanceTechs: 0,
    qualityTechs: 0,
    teamLeaders: 0,
    operators: 0,
  });
  const [alertStats, setAlertStats] = useState({ totalPending: 0, inProgress: 0 });
  const [machinesStats, setMachinesStats] = useState({ total: 0 });

  // Departments
  const [departments, setDepartments] = useState<any[]>([]);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState<any>(null);
  const [deptName, setDeptName] = useState('');
  const [deptSubmitting, setDeptSubmitting] = useState(false);

  // Shifts
  const [shifts, setShifts] = useState<any[]>([]);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [editingShift, setEditingShift] = useState<any>(null);
  const [shiftName, setShiftName] = useState('');
  const [shiftStart, setShiftStart] = useState('');
  const [shiftEnd, setShiftEnd] = useState('');
  const [shiftSubmitting, setShiftSubmitting] = useState(false);

  const [refreshing, setRefreshing] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchAll = useCallback(async () => {
    try {
      const [usersRes, alertsRes, machinesRes, deptsRes, shiftsRes] = await Promise.all([
        axios.get(`${API_URL}/users/stats`, { headers }),
        axios.get(`${API_URL}/alerts/stats`, { headers }),
        axios.get(`${API_URL}/machines/stats`, { headers }),
        axios.get(`${API_URL}/settings/departements`, { headers }),
        axios.get(`${API_URL}/settings/shifts`, { headers }),
      ]);

      setUserStats({
        maintenanceManagers: usersRes.data.maintenanceManagers || 0,
        qualityManagers: usersRes.data.qualityManagers || 0,
        productionManagers: usersRes.data.productionManagers || 0,
        maintenanceTechs: usersRes.data.maintenanceTechs || 0,
        qualityTechs: usersRes.data.qualityTechs || 0,
        teamLeaders: usersRes.data.teamLeaders || 0,
        operators: usersRes.data.operators || 0,
      });
      setAlertStats({
        totalPending: alertsRes.data.totalPending || 0,
        inProgress: alertsRes.data.inProgress || 0,
      });
      setMachinesStats({ total: machinesRes.data.total || 0 });
      setDepartments(deptsRes.data || []);
      setShifts(shiftsRes.data || []);
    } catch (error) {
      console.error('Error fetching data', error);
    }
  }, [token]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };

  // ─── Departments CRUD ───
  const openCreateDept = () => {
    setEditingDept(null);
    setDeptName('');
    setShowDeptModal(true);
  };

  const openEditDept = (dept: any) => {
    setEditingDept(dept);
    setDeptName(dept.nom);
    setShowDeptModal(true);
  };

  const handleSaveDept = async () => {
    if (!deptName.trim()) return;
    setDeptSubmitting(true);
    try {
      if (editingDept) {
        await axios.put(`${API_URL}/settings/departements/${editingDept.id}`, { nom: deptName.trim() }, { headers });
      } else {
        await axios.post(`${API_URL}/settings/departements`, { nom: deptName.trim() }, { headers });
      }
      setShowDeptModal(false);
      fetchAll();
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to save department');
    } finally {
      setDeptSubmitting(false);
    }
  };

  const handleDeleteDept = (dept: any) => {
    Alert.alert('Delete Department', `Delete "${dept.nom}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${API_URL}/settings/departements/${dept.id}`, { headers });
            fetchAll();
          } catch (error: any) {
            Alert.alert('Error', error?.response?.data?.message || 'Failed to delete');
          }
        },
      },
    ]);
  };

  // ─── Shifts CRUD ───
  const openCreateShift = () => {
    setEditingShift(null);
    setShiftName('');
    setShiftStart('');
    setShiftEnd('');
    setShowShiftModal(true);
  };

  const openEditShift = (shift: any) => {
    setEditingShift(shift);
    setShiftName(shift.nom);
    const start = shift.heureDebut ? new Date(shift.heureDebut) : null;
    const end = shift.heureFin ? new Date(shift.heureFin) : null;
    setShiftStart(start ? `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}` : '');
    setShiftEnd(end ? `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}` : '');
    setShowShiftModal(true);
  };

  const handleSaveShift = async () => {
    if (!shiftName.trim() || !shiftStart.trim() || !shiftEnd.trim()) return;
    setShiftSubmitting(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const body = {
        nom: shiftName.trim(),
        heureDebut: `${today}T${shiftStart}:00.000Z`,
        heureFin: `${today}T${shiftEnd}:00.000Z`,
      };
      if (editingShift) {
        await axios.put(`${API_URL}/settings/shifts/${editingShift.id}`, body, { headers });
      } else {
        await axios.post(`${API_URL}/settings/shifts`, body, { headers });
      }
      setShowShiftModal(false);
      fetchAll();
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to save shift');
    } finally {
      setShiftSubmitting(false);
    }
  };

  const handleDeleteShift = (shift: any) => {
    Alert.alert('Delete Shift', `Delete "${shift.nom}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${API_URL}/settings/shifts/${shift.id}`, { headers });
            fetchAll();
          } catch (error: any) {
            Alert.alert('Error', error?.response?.data?.message || 'Failed to delete');
          }
        },
      },
    ]);
  };

  // ─── Render ───
  const renderDashboard = () => (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Stats */}
      <Text style={styles.section}>Overview</Text>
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
          <Text style={styles.number}>{machinesStats.total}</Text>
          <Text style={styles.label}>Machines</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.number}>{departments.length}</Text>
          <Text style={styles.label}>Departments</Text>
        </View>
      </View>

      <Text style={styles.section}>Managers</Text>
      <View style={styles.statsRow}>
        <View style={styles.card}>
          <Text style={styles.number}>{userStats.productionManagers}</Text>
          <Text style={styles.label}>Production Mgrs</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.number}>{userStats.maintenanceManagers}</Text>
          <Text style={styles.label}>Maintenance Mgrs</Text>
        </View>
      </View>
      <View style={styles.statsRow}>
        <View style={styles.card}>
          <Text style={styles.number}>{userStats.qualityManagers}</Text>
          <Text style={styles.label}>Quality Mgrs</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.number}>{userStats.teamLeaders + userStats.maintenanceTechs + userStats.qualityTechs + userStats.operators}</Text>
          <Text style={styles.label}>Total Staff</Text>
        </View>
      </View>

      {/* Actions */}
      <Text style={styles.section}>Management</Text>

      <TouchableOpacity
        style={styles.menuItem}
        onPress={() => navigation.navigate('ManageUsers', { token, user })}
      >
        <Text style={styles.menuTitle}>Managers</Text>
        <Text style={styles.menuDesc}>Create & manage manager accounts</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuItem}
        onPress={() => navigation.navigate('MaintenanceAlertsScreen', { token })}
      >
        <Text style={styles.menuTitle}>Alerts Overview</Text>
        <Text style={styles.menuDesc}>View all alerts across departments</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuItem}
        onPress={() => navigation.navigate('MachinesScreen', { token })}
      >
        <Text style={styles.menuTitle}>Machines</Text>
        <Text style={styles.menuDesc}>View all machines</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderDepartments = () => (
    <View style={styles.tabContent}>
      <View style={styles.tabHeader}>
        <Text style={styles.tabTitle}>Departments ({departments.length})</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openCreateDept}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={departments}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => (
          <View style={styles.listCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.listCardTitle}>{item.nom}</Text>
              <Text style={styles.listCardMeta}>
                {item._count?.users || 0} users · {item._count?.machines || 0} machines
              </Text>
            </View>
            <View style={styles.listActions}>
              <TouchableOpacity onPress={() => openEditDept(item)} style={styles.editBtn}>
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDeleteDept(item)} style={styles.deleteBtn}>
                <Text style={styles.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No departments yet.</Text>}
      />
    </View>
  );

  const renderShifts = () => (
    <View style={styles.tabContent}>
      <View style={styles.tabHeader}>
        <Text style={styles.tabTitle}>Shifts ({shifts.length})</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openCreateShift}>
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={shifts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderItem={({ item }) => {
          const start = item.heureDebut ? new Date(item.heureDebut) : null;
          const end = item.heureFin ? new Date(item.heureFin) : null;
          const formatTime = (d: Date | null) =>
            d ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '--:--';
          return (
            <View style={styles.listCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.listCardTitle}>{item.nom}</Text>
                <Text style={styles.listCardMeta}>
                  {formatTime(start)} → {formatTime(end)} · {item._count?.users || 0} users
                </Text>
              </View>
              <View style={styles.listActions}>
                <TouchableOpacity onPress={() => openEditShift(item)} style={styles.editBtn}>
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleDeleteShift(item)} style={styles.deleteBtn}>
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.emptyText}>No shifts yet.</Text>}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Text style={styles.headerIconText}>🏭</Text>
          </View>
          <View>
            <Text style={styles.title}>Plant Manager</Text>
            <Text style={styles.subtitle}>{user.prenom} {user.nom}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => navigation.replace('Login')}>
          <Text style={styles.logoutText}>⏻</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['dashboard', 'departments', 'shifts'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      {activeTab === 'dashboard' && renderDashboard()}
      {activeTab === 'departments' && renderDepartments()}
      {activeTab === 'shifts' && renderShifts()}

      {/* Department Modal */}
      <Modal visible={showDeptModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingDept ? 'Edit Department' : 'New Department'}</Text>
            <TextInput
              style={styles.input}
              placeholder="Department name"
              value={deptName}
              onChangeText={setDeptName}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setShowDeptModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveDept}
                disabled={deptSubmitting || !deptName.trim()}
              >
                <Text style={styles.saveBtnText}>{deptSubmitting ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Shift Modal */}
      <Modal visible={showShiftModal} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingShift ? 'Edit Shift' : 'New Shift'}</Text>
            <TextInput
              style={styles.input}
              placeholder="Shift name"
              value={shiftName}
              onChangeText={setShiftName}
            />
            <TextInput
              style={styles.input}
              placeholder="Start time (HH:MM)"
              value={shiftStart}
              onChangeText={setShiftStart}
            />
            <TextInput
              style={styles.input}
              placeholder="End time (HH:MM)"
              value={shiftEnd}
              onChangeText={setShiftEnd}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setShowShiftModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn]}
                onPress={handleSaveShift}
                disabled={shiftSubmitting || !shiftName.trim() || !shiftStart.trim() || !shiftEnd.trim()}
              >
                <Text style={styles.saveBtnText}>{shiftSubmitting ? 'Saving...' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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

  tabs: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#1E3A5F' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#999' },
  tabTextActive: { color: '#1E3A5F' },

  content: { padding: 20 },
  tabContent: { flex: 1 },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    width: '48%',
    elevation: 2,
  },
  number: { fontSize: 20, fontWeight: '700', color: '#1E3A5F' },
  label: { fontSize: 12, color: '#777', marginTop: 5 },

  section: { marginTop: 20, marginBottom: 10, fontWeight: '700', fontSize: 15 },

  menuItem: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
  },
  menuTitle: { fontWeight: '600', fontSize: 14 },
  menuDesc: { fontSize: 12, color: '#777', marginTop: 2 },

  tabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  tabTitle: { fontSize: 16, fontWeight: '700' },
  addBtn: {
    backgroundColor: '#1E3A5F',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addBtnText: { color: '#FFF', fontWeight: '600', fontSize: 13 },

  listContent: { paddingHorizontal: 20 },
  listCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1,
  },
  listCardTitle: { fontSize: 15, fontWeight: '600' },
  listCardMeta: { fontSize: 12, color: '#777', marginTop: 4 },
  listActions: { flexDirection: 'row', gap: 8 },
  editBtn: {
    backgroundColor: '#E8F0FE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  editBtnText: { color: '#1E3A5F', fontSize: 12, fontWeight: '600' },
  deleteBtn: {
    backgroundColor: '#FDECEC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteBtnText: { color: '#D32F2F', fontSize: 12, fontWeight: '600' },

  emptyText: { textAlign: 'center', color: '#999', marginTop: 40 },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  modalBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  cancelBtn: { backgroundColor: '#F0F0F0' },
  cancelBtnText: { color: '#555', fontWeight: '600' },
  saveBtn: { backgroundColor: '#1E3A5F' },
  saveBtnText: { color: '#FFF', fontWeight: '600' },
});
